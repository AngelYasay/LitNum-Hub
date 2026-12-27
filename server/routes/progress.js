import { Router } from 'express'
import { execute, queryAll, queryOne } from '../db.js'
import { requireAuth } from '../auth.js'
import { evaluateLevelRun, isValidLevel } from '../scoring.js'

const router = Router()
const MAX_DRAFT_BYTES = 32 * 1024

async function loadUserRecords(userId) {
  const rows = await queryAll(
    'SELECT module, level, points, passed, stars, review_json FROM level_records WHERE user_id = ?',
    [userId],
  )
  const records = { literacy: {}, numeracy: {} }
  for (const row of rows) {
    let review
    if (row.review_json) {
      try {
        review = JSON.parse(row.review_json)
      } catch {
        review = undefined
      }
    }
    records[row.module][row.level] = {
      points: row.points,
      passed: Boolean(row.passed),
      stars: row.stars,
      ...(review ? { review } : {}),
    }
  }
  return records
}

async function loadUserDrafts(userId) {
  const rows = await queryAll(
    'SELECT module, level, draft_json FROM quest_drafts WHERE user_id = ? ORDER BY updated_at DESC',
    [userId],
  )
  const drafts = []
  for (const row of rows) {
    try {
      const draft = JSON.parse(row.draft_json)
      drafts.push({ module: row.module, number: row.level, draft })
    } catch {
      // Ignore corrupt draft rows.
    }
  }
  return drafts
}

router.get('/progress', requireAuth, async (req, res) => {
  try {
    const [records, drafts] = await Promise.all([
      loadUserRecords(req.user.id),
      loadUserDrafts(req.user.id),
    ])
    return res.json({ records, drafts })
  } catch (err) {
    console.error('Load progress error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not load your saved progress.' })
  }
})

router.put('/quests/draft', requireAuth, async (req, res) => {
  const module = req.body?.module
  const level = Number(req.body?.level)
  const draft = req.body?.draft

  if (!isValidLevel(module, level)) {
    return res.status(400).json({ error: 'Invalid module or level.' })
  }
  if (!draft || typeof draft !== 'object' || !draft.run || typeof draft.run !== 'object') {
    return res.status(400).json({ error: 'Invalid quest draft.' })
  }

  const serialized = JSON.stringify(draft)
  if (Buffer.byteLength(serialized, 'utf8') > MAX_DRAFT_BYTES) {
    return res.status(413).json({ error: 'Quest draft is too large.' })
  }

  try {
    const now = new Date().toISOString()
    await execute(
      `INSERT INTO quest_drafts (user_id, module, level, draft_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, module, level) DO UPDATE SET
         draft_json = excluded.draft_json,
         updated_at = excluded.updated_at`,
      [req.user.id, module, level, serialized, now],
    )
    return res.json({ ok: true })
  } catch (err) {
    console.error('Save draft error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not save your unfinished quest.' })
  }
})

router.delete('/quests/draft/:module/:level', requireAuth, async (req, res) => {
  const module = req.params.module
  const level = Number(req.params.level)
  if (!isValidLevel(module, level)) {
    return res.status(400).json({ error: 'Invalid module or level.' })
  }

  try {
    await execute(
      'DELETE FROM quest_drafts WHERE user_id = ? AND module = ? AND level = ?',
      [req.user.id, module, level],
    )
    return res.json({ ok: true })
  } catch (err) {
    console.error('Delete draft error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not clear your unfinished quest.' })
  }
})

router.post('/quests/complete', requireAuth, async (req, res) => {
  const module = req.body?.module
  const level = Number(req.body?.level)
  const events = req.body?.events
  const hintedQuestions = req.body?.hintedQuestions

  if (!isValidLevel(module, level)) {
    return res.status(400).json({ error: 'Invalid module or level.' })
  }

  try {
    if (level > 1) {
      const prev = await queryOne(
        'SELECT passed FROM level_records WHERE user_id = ? AND module = ? AND level = ?',
        [req.user.id, module, level - 1],
      )
      if (!prev?.passed) {
        return res.status(403).json({ error: `Pass level ${level - 1} to unlock level ${level}.` })
      }
    }

    const evaluation = evaluateLevelRun(module, level, events, hintedQuestions)
    if (!evaluation.ok) {
      return res.status(400).json({ error: evaluation.error })
    }

    const existing = await queryOne(
      'SELECT points, stars, passed FROM level_records WHERE user_id = ? AND module = ? AND level = ?',
      [req.user.id, module, level],
    )

    const bestPoints = Math.max(existing?.points ?? 0, evaluation.points)
    const bestStars = Math.max(existing?.stars ?? 0, evaluation.stars)
    const added = bestPoints - (existing?.points ?? 0)
    const reviewJson = JSON.stringify(evaluation.review)
    const now = new Date().toISOString()

    await execute(
      `INSERT INTO level_records (user_id, module, level, points, passed, stars, review_json, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?)
       ON CONFLICT(user_id, module, level) DO UPDATE SET
         points = excluded.points,
         passed = 1,
         stars = excluded.stars,
         review_json = excluded.review_json,
         updated_at = excluded.updated_at`,
      [req.user.id, module, level, bestPoints, bestStars, reviewJson, now],
    )

    await execute(
      'DELETE FROM quest_drafts WHERE user_id = ? AND module = ? AND level = ?',
      [req.user.id, module, level],
    )

    return res.json({
      record: { points: bestPoints, passed: true, stars: bestStars, review: evaluation.review },
      computed: { points: evaluation.points, stars: evaluation.stars, added, review: evaluation.review },
      records: await loadUserRecords(req.user.id),
    })
  } catch (err) {
    console.error('Complete quest error:', err?.message || 'unknown error')
    return res.status(500).json({ error: 'Could not save your score right now.' })
  }
})

export default router
