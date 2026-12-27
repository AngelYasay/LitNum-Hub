import crypto from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { db } from '../db.js'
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
const OAUTH_STATE_COOKIE = 'litnum_oauth_state'

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
})

function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

function normalizeEmail(raw) {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
}

function normalizeName(raw) {
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : ''
}

router.get('/config', (_req, res) => {
  res.json({ googleEnabled: isGoogleConfigured() })
})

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

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
  if (existing) {
    return res.status(409).json({
      field: 'email',
      error: 'An account with this email already exists. Try logging in instead.',
    })
  }

  const passwordHash = await hashPassword(password)
  const now = new Date().toISOString()

  try {
    const info = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, bio, photo, created_at, updated_at)
         VALUES (?, ?, ?, '', '', ?, ?)`,
      )
      .run(name, email, passwordHash, now, now)

    const user = db
      .prepare('SELECT id, name, email, bio, photo FROM users WHERE id = ?')
      .get(info.lastInsertRowid)

    const token = createSession(user.id)
    res.cookie(SESSION_COOKIE, token, cookieOptions())
    return res.status(201).json({ user: publicUser(user) })
  } catch (err) {
    if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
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

  const user = db
    .prepare('SELECT id, name, email, password_hash, bio, photo FROM users WHERE email = ?')
    .get(email)

  if (!user || !user.password_hash) {
    return res.status(401).json({ field: 'password', error: 'Incorrect email or password.' })
  }

  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) {
    return res.status(401).json({ field: 'password', error: 'Incorrect email or password.' })
  }

  const token = createSession(user.id)
  res.cookie(SESSION_COOKIE, token, cookieOptions())
  return res.json({ user: publicUser(user) })
})

router.post('/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE]
  if (token) deleteSession(token)
  res.clearCookie(SESSION_COOKIE, cookieOptions(0))
  return res.json({ ok: true })
})

router.get('/google', (req, res) => {
  if (!isGoogleConfigured()) {
    return res.status(503).json({ error: 'Google sign-in is not available right now.' })
  }

  const state = crypto.randomBytes(24).toString('hex')
  res.cookie(OAUTH_STATE_COOKIE, state, cookieOptions(10 * 60 * 1000))

  const origin = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`
  const redirectUri = `${origin.replace(/\/$/, '')}/api/auth/google/callback`

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
})

router.get('/google/callback', async (req, res) => {
  if (!isGoogleConfigured()) {
    return res.redirect('/#home')
  }

  const { code, state } = req.query
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE]
  res.clearCookie(OAUTH_STATE_COOKIE, cookieOptions(0))

  if (!code || !state || !expectedState || state !== expectedState) {
    return res.redirect('/#profile')
  }

  try {
    const origin = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`
    const redirectUri = `${origin.replace(/\/$/, '')}/api/auth/google/callback`

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })
    if (!tokenRes.ok) return res.redirect('/#profile')
    const tokenData = await tokenRes.json()

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })
    if (!profileRes.ok) return res.redirect('/#profile')
    const googleProfile = await profileRes.json()

    const googleId = typeof googleProfile.sub === 'string' ? googleProfile.sub : ''
    const email = normalizeEmail(googleProfile.email)
    const name = normalizeName(googleProfile.name || email.split('@')[0] || 'Learner').slice(0, NAME_LIMIT)
    if (!googleId || !email) return res.redirect('/#profile')

    let user = db
      .prepare('SELECT id, name, email, bio, photo FROM users WHERE google_id = ? OR email = ?')
      .get(googleId, email)

    const now = new Date().toISOString()
    if (!user) {
      const info = db
        .prepare(
          `INSERT INTO users (name, email, password_hash, bio, photo, google_id, created_at, updated_at)
           VALUES (?, ?, NULL, '', '', ?, ?, ?)`,
        )
        .run(name, email, googleId, now, now)
      user = db
        .prepare('SELECT id, name, email, bio, photo FROM users WHERE id = ?')
        .get(info.lastInsertRowid)
    } else {
      db.prepare('UPDATE users SET google_id = ?, updated_at = ? WHERE id = ?').run(googleId, now, user.id)
    }

    const token = createSession(user.id)
    res.cookie(SESSION_COOKIE, token, cookieOptions())
    return res.redirect('/#profile')
  } catch (err) {
    console.error('Google OAuth callback error:', err?.message || 'unknown error')
    return res.redirect('/#profile')
  }
})

export default router
