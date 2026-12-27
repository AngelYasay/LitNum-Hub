export const startingLives = 5

const firstTryPoints = 10
const retryPoints = 5
const streakLength = 3
const streakBonus = 5

export const maxLevelPoints = (questions: number) => questions * firstTryPoints + Math.floor(questions / streakLength) * streakBonus

export type Run = {
  index: number
  attempts: number
  points: number
  streak: number
  solved: number
  first: number
  lives: number
  revived: boolean
}

export const freshRun: Run = {
  index: 0, attempts: 0, points: 0, streak: 0, solved: 0, first: 0, lives: startingLives, revived: false,
}

export function scoreAnswer(run: Run, correct: boolean) {
  if (!run.lives) return { run, points: 0, bonus: 0 }
  const first = run.attempts === 0
  const streak = correct ? run.streak + 1 : 0
  const points = correct ? first ? firstTryPoints : retryPoints : 0
  const bonus = streak > 0 && streak % streakLength === 0 ? streakBonus : 0
  return {
    points,
    bonus,
    run: {
      ...run,
      attempts: run.attempts + 1,
      points: run.points + points + bonus,
      streak,
      solved: run.solved + Number(correct),
      first: run.first + Number(correct && first),
      lives: correct ? run.lives : Math.max(0, run.lives - 1),
    },
  }
}

export function reviveRun(run: Run): Run {
  return run.lives === 0 && !run.revived ? { ...run, lives: 1, revived: true } : run
}

export function starsForRun(run: Run) {
  return run.lives === 0 ? 0 : run.revived ? 1 : run.lives
}
