import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { queryOne } from '../db.js'
import {
  SESSION_COOKIE,
  cookieOptions,
  createSession,
  deleteSession,
  hashPassword,
  publicUser,
  verifyPassword,
} from '../auth.js'

const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_LIMIT = 40
const EMAIL_LIMIT = 254
const PASSWORD_MIN = 8
const PASSWORD_MAX = 128

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
})

function normalizeEmail(raw) {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
}

function normalizeName(raw) {
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : ''
}

router.get('/me', (req, res) => {
  res.json({ user: req.user })
})

router.post('/signup', authLimiter, async (req, res) => {
  const name = normalizeName(req.body?.name)
  const email = normalizeEmail(req.body?.email)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!name || name.length > NAME_LIMIT) {
    return res.status(400).json({ field: 'name', error: `Enter a name up to ${NAME_LIMIT} characters.` })
  }
  if (!email || email.length > EMAIL_LIMIT || !EMAIL_RE.test(email)) {
    return res.status(400).json({ field: 'email', error: 'Enter a valid email address.' })
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return res.status(400).json({
      field: 'password',
      error: `Use a password with at least ${PASSWORD_MIN} characters.`,
    })
  }

  try {
    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email])
    if (existing) {
      return res.status(409).json({
        field: 'email',
        error: 'An account with this email already exists. Try logging in instead.',
      })
    }

    const passwordHash = await hashPassword(password)
    const now = new Date().toISOString()

    const user = await queryOne(
      `INSERT INTO users (name, email, password_hash, bio, photo, created_at, updated_at)
       VALUES (?, ?, ?, '', '', ?, ?)
       RETURNING id, name, email, bio, photo`,
      [name, email, passwordHash, now, now],
    )

    const token = await createSession(user.id)
    res.cookie(SESSION_COOKIE, token, cookieOptions())
    return res.status(201).json({ user: publicUser(user) })
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE' || err?.code === '23505') {
      return res.status(409).json({
        field: 'email',
        error: 'An account with this email already exists. Try logging in instead.',
      })
    }
    console.error('Signup error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not create your account right now. Please try again.' })
  }
})

router.post('/login', authLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!email || !EMAIL_RE.test(email)) {
    return res.status(400).json({ field: 'email', error: 'Enter a valid email address.' })
  }
  if (!password) {
    return res.status(400).json({ field: 'password', error: 'Enter your password.' })
  }

  try {
    const user = await queryOne(
      'SELECT id, name, email, password_hash, bio, photo FROM users WHERE email = ?',
      [email],
    )

    if (!user || !user.password_hash) {
      return res.status(401).json({ field: 'password', error: 'Incorrect email or password.' })
    }

    const valid = await verifyPassword(password, user.password_hash)
    if (!valid) {
      return res.status(401).json({ field: 'password', error: 'Incorrect email or password.' })
    }

    const token = await createSession(user.id)
    res.cookie(SESSION_COOKIE, token, cookieOptions())
    return res.json({ user: publicUser(user) })
  } catch (err) {
    console.error('Login error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not sign in right now. Please try again.' })
  }
})

router.post('/logout', async (req, res) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE]
    if (token) await deleteSession(token)
  } catch {
    // Clear cookie even if session cleanup fails.
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions(0))
  return res.json({ ok: true })
})

export default router
