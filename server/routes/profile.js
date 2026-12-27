import { Router } from 'express'
import { execute, queryOne } from '../db.js'
import { publicUser, requireAuth } from '../auth.js'

const router = Router()

const NAME_LIMIT = 40
const BIO_LIMIT = 140
const PHOTO_PREFIX = 'data:image/jpeg;base64,'
const PHOTO_MAX_CHARS = 220_000

router.put('/', requireAuth, async (req, res) => {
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

  try {
    const now = new Date().toISOString()
    await execute(
      'UPDATE users SET name = ?, bio = ?, photo = ?, updated_at = ? WHERE id = ?',
      [rawName, rawBio, rawPhoto, now, req.user.id],
    )

    const updated = await queryOne(
      'SELECT id, name, email, bio, photo FROM users WHERE id = ?',
      [req.user.id],
    )

    return res.json({ user: publicUser(updated) })
  } catch (err) {
    console.error('Profile update error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not save your profile right now.' })
  }
})

export default router
