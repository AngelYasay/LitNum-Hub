import { Router } from 'express'
import { db } from '../db.js'
import { publicUser, requireAuth } from '../auth.js'

const router = Router()

const NAME_LIMIT = 40
const BIO_LIMIT = 140
const PHOTO_PREFIX = 'data:image/jpeg;base64,'
const PHOTO_MAX_CHARS = 220_000 // ~165 KB binary cap for 256x256 JPEG

router.put('/', requireAuth, (req, res) => {
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  const rawBio = typeof req.body?.bio === 'string' ? req.body.bio.trim() : ''
  const rawPhoto = typeof req.body?.photo === 'string' ? req.body.photo : ''

  if (!rawName || rawName.length > NAME_LIMIT) {
    return res.status(400).json({ error: `Enter a display name up to ${NAME_LIMIT} characters.` })
  }
  if (rawBio.length > BIO_LIMIT) {
    return res.status(400).json({ error: `Keep your bio under ${BIO_LIMIT} characters.` })
  }
  if (rawPhoto) {
    if (!rawPhoto.startsWith(PHOTO_PREFIX)) {
      return res.status(400).json({ error: 'Profile pictures must be resized JPEG images.' })
    }
    if (rawPhoto.length > PHOTO_MAX_CHARS) {
      return res.status(413).json({ error: 'Profile picture is too large. Try a smaller image.' })
    }
    const base64Part = rawPhoto.slice(PHOTO_PREFIX.length)
    if (!/^[A-Za-z0-9+/]+=*$/.test(base64Part)) {
      return res.status(400).json({ error: 'Invalid profile picture data.' })
    }
  }

  const now = new Date().toISOString()
  db.prepare('UPDATE users SET name = ?, bio = ?, photo = ?, updated_at = ? WHERE id = ?').run(
    rawName,
    rawBio,
    rawPhoto,
    now,
    req.user.id,
  )

  const updated = db
    .prepare('SELECT id, name, email, bio, photo FROM users WHERE id = ?')
    .get(req.user.id)

  return res.json({ user: publicUser(updated) })
})

export default router
