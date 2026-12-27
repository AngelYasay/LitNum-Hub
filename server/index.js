import 'dotenv/config'
import cookieParser from 'cookie-parser'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { attachUser, deleteExpiredSessions } from './auth.js'
import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import progressRoutes from './routes/progress.js'

const app = express()
const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod')
const port = parseInt(process.env.API_PORT || process.env.PORT || '3001', 10)

if (isProd) {
  app.set('trust proxy', 1)
}

app.use(express.json({ limit: '300kb' }))
app.use(cookieParser())
app.use(attachUser)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api', progressRoutes)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' })
})

const distDir = path.resolve(import.meta.dirname, '..', 'dist')
if (isProd && fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' })
  }
  console.error('Server error:', err?.message || 'unknown error')
  return res.status(500).json({ error: 'Something went wrong on the server.' })
})

deleteExpiredSessions()
setInterval(deleteExpiredSessions, 60 * 60 * 1000).unref()

app.listen(port, () => {
  console.log(`LitNum Hub API listening on http://localhost:${port}`)
})
