import 'dotenv/config'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import app from './app.js'
import { deleteExpiredSessions } from './auth.js'

const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod')
const port = parseInt(process.env.API_PORT || process.env.PORT || '3001', 10)

const distDir = path.resolve(import.meta.dirname, '..', 'dist')
if (isProd && fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

deleteExpiredSessions().catch(() => {})
setInterval(() => {
  deleteExpiredSessions().catch(() => {})
}, 60 * 60 * 1000).unref()

app.listen(port, () => {
  console.log(`LitNum Hub API listening on http://localhost:${port}`)
})
