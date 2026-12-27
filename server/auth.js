import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { execute, queryOne } from './db.js'

export const SESSION_COOKIE = 'litnum_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const BCRYPT_ROUNDS = 12

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export function verifyPassword(password, hash) {
  if (!hash) return Promise.resolve(false)
  return bcrypt.compare(password, hash)
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function cookieOptions(maxAge = SESSION_TTL_MS) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL) || process.argv.includes('--prod')
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd && !process.env.ALLOW_INSECURE_COOKIE,
    path: '/',
    maxAge,
  }
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS)
  await execute(
    'INSERT INTO sessions (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)',
    [userId, hashToken(token), expiresAt.toISOString(), now.toISOString()],
  )
  return token
}

export async function deleteSession(token) {
  if (!token) return
  await execute('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)])
}

export async function deleteExpiredSessions() {
  await execute('DELETE FROM sessions WHERE expires_at <= ?', [new Date().toISOString()])
}

export function publicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    bio: row.bio ?? '',
    photo: row.photo ?? '',
  }
}

export async function attachUser(req, _res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE]
    req.user = null
    if (!token || typeof token !== 'string') return next()

    const row = await queryOne(
      `SELECT u.id, u.name, u.email, u.bio, u.photo, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
      [hashToken(token)],
    )

    if (!row) return next()

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await deleteSession(token)
      return next()
    }

    req.user = publicUser(row)
    next()
  } catch (err) {
    next(err)
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in to continue.' })
  }
  next()
}
