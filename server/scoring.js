import { matchesSolution, questData } from '../src/quest-data.ts'
import { freshRun, reviveRun, scoreAnswer, starsForRun } from '../src/quest-run.ts'

export const MODULES = ['literacy', 'numeracy']
export const levelCount = questData.literacy.length

export function isValidModule(module) {
  return MODULES.includes(module)
}

export function isValidLevel(module, level) {
  return (
    isValidModule(module) &&
    Number.isInteger(level) &&
    level >= 1 &&
    level <= questData[module].length
  )
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function checkQuestionAnswer(question, answer) {
  if (question.kind === 'choice') {
    return Number.isInteger(answer) && answer === question.answer
  }
  if (!Array.isArray(answer) || !answer.every((v) => Number.isInteger(v))) {
    return false
  }
  if (question.kind === 'scramble') {
    if (answer.length !== question.letters.length) return false
    const unique = new Set(answer)
    if (unique.size !== question.letters.length) return false
    if (answer.some((idx) => idx < 0 || idx >= question.letters.length)) return false
    return answer.map((idx) => question.letters[idx]).join('') === question.word
  }
  if (question.kind === 'match') {
    return matchesSolution(question, answer)
  }
  if (question.kind === 'order') {
    return arraysEqual(answer, question.solution)
  }
  return false
}

/**
 * Replays a learner's answer & revive history using src/quest-data.ts and src/quest-run.ts
 * so points, stars, and pass status are always computed authoritatively on the server.
 */
export function evaluateLevelRun(module, levelNumber, events, hintedQuestions = []) {
  if (!isValidLevel(module, levelNumber)) {
    return { ok: false, error: 'Invalid module or level.' }
  }
  if (!Array.isArray(events) || events.length === 0 || events.length > 200) {
    return { ok: false, error: 'Invalid answer history.' }
  }

  const hintedSet = new Set(
    Array.isArray(hintedQuestions)
      ? hintedQuestions.filter((idx) => Number.isInteger(idx) && idx >= 0)
      : [],
  )

  const level = questData[module][levelNumber - 1]
  let run = { ...freshRun }
  let awaitingNext = false
  const reviewMap = new Map()

  for (const event of events) {
    if (!event || typeof event !== 'object') {
      return { ok: false, error: 'Malformed event.' }
    }

    if (event.type === 'revive') {
      if (run.lives !== 0 || run.revived || awaitingNext) {
        return { ok: false, error: 'Invalid revive action.' }
      }
      run = reviveRun(run)
      continue
    }

    if (event.type === 'answer') {
      if (awaitingNext) {
        if (run.index + 1 >= level.questions.length) {
          return { ok: false, error: 'Extra answers after level completion.' }
        }
        run = { ...run, index: run.index + 1, attempts: 0 }
        awaitingNext = false
      }
      if (!run.lives) {
        return { ok: false, error: 'Cannot answer with no lives remaining.' }
      }

      const question = level.questions[run.index]
      if (!question) {
        return { ok: false, error: 'Question index out of range.' }
      }

      const correct = checkQuestionAnswer(question, event.answer)
      const scored = scoreAnswer(run, correct)
      const entry = reviewMap.get(run.index) ?? {
        questionIndex: run.index,
        attempts: [],
        hintUsed: hintedSet.has(run.index),
      }
      entry.attempts.push({
        answer: Array.isArray(event.answer) ? [...event.answer] : event.answer,
        correct,
        points: scored.points,
        bonus: scored.bonus,
      })
      reviewMap.set(run.index, entry)

      run = scored.run
      if (correct) {
        awaitingNext = true
      }
      continue
    }

    return { ok: false, error: 'Unknown event type.' }
  }

  if (!awaitingNext || run.index !== level.questions.length - 1 || run.solved !== level.questions.length || run.lives <= 0) {
    return { ok: false, error: 'Level is not completed.' }
  }

  const stars = starsForRun(run)
  const items = [...reviewMap.values()].sort((a, b) => a.questionIndex - b.questionIndex)
  return {
    ok: true,
    points: run.points,
    stars,
    passed: true,
    run,
    review: {
      completed: true,
      points: run.points,
      stars,
      items,
    },
  }
}
