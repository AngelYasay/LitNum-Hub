import 'dotenv/config'
import { execute, queryOne } from '../db.js'
import { hashPassword } from '../auth.js'

const [, , rawEmail, newPassword] = process.argv

if (!rawEmail || !newPassword) {
  console.error('Usage: npm run reset-password -- <student-email> <new-password>')
  process.exit(1)
}

const email = rawEmail.trim().toLowerCase()
if (newPassword.length < 8 || newPassword.length > 128) {
  console.error('Error: New password must be between 8 and 128 characters.')
  process.exit(1)
}

const user = await queryOne('SELECT id, name, email FROM users WHERE email = ?', [email])
if (!user) {
  console.error(`Error: No learner account found for ${email}.`)
  process.exit(1)
}

const passwordHash = await hashPassword(newPassword)
const now = new Date().toISOString()

await execute('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [
  passwordHash,
  now,
  user.id,
])
await execute('DELETE FROM sessions WHERE user_id = ?', [user.id])

console.log(`Password reset for ${user.name} (${user.email}). Active sessions were cleared.`)
