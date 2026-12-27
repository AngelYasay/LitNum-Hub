import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateAuthProfile,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore'
import { auth, firestore } from './firebase'
import { matchesSolution, questData, type Module, type Question } from './quest-data'
import { freshRun, reviveRun, scoreAnswer, starsForRun } from './quest-run'
import type {
  LevelReview,
  QuestDraft,
  QuestDraftEntry,
  QuestEvent,
  QuestionReview,
  Records,
} from './Quest'

export type User = {
  id: string | number
  name: string
  email: string
  bio: string
  photo: string
}

export class ApiError extends Error {
  status: number
  field?: string
  constructor(message: string, status: number, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

function mapFirebaseError(err: unknown, fallback: string): ApiError {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : ''
  switch (code) {
    case 'auth/email-already-in-use':
      return new ApiError('An account with this email already exists. Try logging in instead.', 409, 'email')
    case 'auth/invalid-email':
      return new ApiError('Enter a valid email address.', 400, 'email')
    case 'auth/weak-password':
      return new ApiError('Use a password with at least 8 characters.', 400, 'password')
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new ApiError('Incorrect email or password.', 401, 'password')
    case 'auth/too-many-requests':
      return new ApiError('Too many sign-in attempts. Please wait a few minutes and try again.', 429)
    case 'auth/network-request-failed':
    case 'unavailable':
      return new ApiError('You appear to be offline or the server could not be reached.', 0)
    default:
      return new ApiError(fallback, 500)
  }
}

function requireUid(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new ApiError('Please sign in to continue.', 401)
  return uid
}

async function loadProfile(uid: string): Promise<User> {
  const ref = doc(firestore, 'users', uid)
  const snap = await getDoc(ref)
  const current = auth.currentUser
  const fallbackName = (current?.displayName || current?.email?.split('@')[0] || 'Learner').trim().slice(0, 40)
  const fallbackEmail = (current?.email || '').trim().toLowerCase()

  if (snap.exists()) {
    const data = snap.data()
    return {
      id: uid,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : fallbackName,
      email: typeof data.email === 'string' ? data.email : fallbackEmail,
      bio: typeof data.bio === 'string' ? data.bio : '',
      photo: typeof data.photo === 'string' ? data.photo : '',
    }
  }

  const fresh: User = {
    id: uid,
    name: fallbackName,
    email: fallbackEmail,
    bio: '',
    photo: '',
  }
  await setDoc(ref, {
    name: fresh.name,
    email: fresh.email,
    bio: '',
    photo: '',
    updatedAt: new Date().toISOString(),
  })
  return fresh
}

export async function getMe(): Promise<{ user: User | null }> {
  await auth.authStateReady()
  if (!auth.currentUser) return { user: null }
  try {
    const user = await loadProfile(auth.currentUser.uid)
    return { user }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not load your learner profile.')
  }
}

export async function signup(payload: { name: string; email: string; password: string }): Promise<{ user: User }> {
  const name = payload.name.trim().replace(/\s+/g, ' ').slice(0, 40)
  const email = payload.email.trim().toLowerCase()
  const password = payload.password

  if (!name) throw new ApiError('Enter a name up to 40 characters.', 400, 'name')
  if (!email) throw new ApiError('Enter a valid email address.', 400, 'email')
  if (password.length < 8) throw new ApiError('Use a password with at least 8 characters.', 400, 'password')

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateAuthProfile(cred.user, { displayName: name })
    const user: User = { id: cred.user.uid, name, email, bio: '', photo: '' }
    await setDoc(doc(firestore, 'users', cred.user.uid), {
      name,
      email,
      bio: '',
      photo: '',
      updatedAt: new Date().toISOString(),
    })
    return { user }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not create your account right now. Please try again.')
  }
}

export async function login(payload: { email: string; password: string }): Promise<{ user: User }> {
  const email = payload.email.trim().toLowerCase()
  const password = payload.password
  if (!email) throw new ApiError('Enter a valid email address.', 400, 'email')
  if (!password) throw new ApiError('Enter your password.', 400, 'password')

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const user = await loadProfile(cred.user.uid)
    return { user }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not sign in right now. Please try again.')
  }
}

export async function logout(): Promise<{ ok: boolean }> {
  await signOut(auth)
  return { ok: true }
}

export async function updateProfile(payload: { name: string; bio: string; photo: string }): Promise<{ user: User }> {
  const uid = requireUid()
  const name = payload.name.trim().slice(0, 40)
  const bio = payload.bio.trim().slice(0, 140)
  const photo = payload.photo || ''

  if (!name) throw new ApiError('Enter a display name up to 40 characters.', 400)
  if (photo && (!photo.startsWith('data:image/jpeg;base64,') || photo.length > 220_000)) {
    throw new ApiError('Profile picture is too large or not a JPEG image.', 413)
  }

  const email = (auth.currentUser?.email || '').trim().toLowerCase()
  try {
    await setDoc(doc(firestore, 'users', uid), {
      name,
      email,
      bio,
      photo,
      updatedAt: new Date().toISOString(),
    })
    if (auth.currentUser) {
      await updateAuthProfile(auth.currentUser, { displayName: name }).catch(() => {})
    }
    return { user: { id: uid, name, email, bio, photo } }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not save your profile right now.')
  }
}

async function fetchUserRecords(uid: string): Promise<Records> {
  const snap = await getDocs(collection(firestore, 'users', uid, 'levelRecords'))
  const records: Records = { literacy: {}, numeracy: {} }
  for (const docSnap of snap.docs) {
    const data = docSnap.data()
    const mod = data.module as Module
    const level = Number(data.level)
    if ((mod === 'literacy' || mod === 'numeracy') && Number.isInteger(level) && level >= 1) {
      records[mod][level] = {
        points: Number(data.points) || 0,
        passed: Boolean(data.passed),
        stars: Number(data.stars) || 0,
        ...(data.review ? { review: data.review as LevelReview } : {}),
      }
    }
  }
  return records
}

export async function getProgress(): Promise<{ records: Records; drafts: QuestDraftEntry[] }> {
  const uid = requireUid()
  try {
    const [records, draftSnap] = await Promise.all([
      fetchUserRecords(uid),
      getDocs(collection(firestore, 'users', uid, 'questDrafts')),
    ])
    const draftRows = draftSnap.docs
      .map((d) => ({ data: d.data(), updatedAt: String(d.data().updatedAt || '') }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    const drafts: QuestDraftEntry[] = []
    for (const row of draftRows) {
      const mod = row.data.module as Module
      const level = Number(row.data.level)
      if ((mod === 'literacy' || mod === 'numeracy') && Number.isInteger(level) && row.data.draft) {
        drafts.push({ module: mod, number: level, draft: row.data.draft as QuestDraft })
      }
    }
    return { records, drafts }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not load your saved progress.')
  }
}

export async function saveDraftRemote(module: Module, level: number, draft: QuestDraft): Promise<{ ok: boolean }> {
  const uid = requireUid()
  try {
    await setDoc(doc(firestore, 'users', uid, 'questDrafts', `${module}_${level}`), {
      module,
      level,
      draft: JSON.parse(JSON.stringify(draft)),
      updatedAt: new Date().toISOString(),
    })
    return { ok: true }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not save your unfinished quest.')
  }
}

export async function deleteDraftRemote(module: Module, level: number): Promise<{ ok: boolean }> {
  const uid = requireUid()
  try {
    await deleteDoc(doc(firestore, 'users', uid, 'questDrafts', `${module}_${level}`))
    return { ok: true }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not clear your unfinished quest.')
  }
}

function arraysEqual(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

function checkQuestionAnswer(question: Question, answer: number | number[]) {
  if (question.kind === 'choice') return typeof answer === 'number' && answer === question.answer
  if (!Array.isArray(answer)) return false
  if (question.kind === 'scramble') {
    return answer.length === question.letters.length && answer.map((i) => question.letters[i]).join('') === question.word
  }
  if (question.kind === 'match') return matchesSolution(question, answer)
  return arraysEqual(answer, question.solution)
}

export async function completeLevelRemote(
  module: Module,
  level: number,
  events: QuestEvent[],
  hintedQuestions: number[],
): Promise<{
  record: { points: number; passed: boolean; stars: number; review: LevelReview }
  computed: { points: number; stars: number; added: number; review: LevelReview }
  records: Records
}> {
  const uid = requireUid()
  const levelObj = questData[module][level - 1]
  if (!levelObj) throw new ApiError('Invalid module or level.', 400)

  const hintedSet = new Set(hintedQuestions)
  let run = { ...freshRun }
  let awaitingNext = false
  const reviewMap = new Map<number, QuestionReview>()

  for (const event of events) {
    if (event.type === 'revive') {
      run = reviveRun(run)
      continue
    }
    if (awaitingNext) {
      run = { ...run, index: run.index + 1, attempts: 0 }
      awaitingNext = false
    }
    const q = levelObj.questions[run.index]
    const correct = checkQuestionAnswer(q, event.answer)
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
    if (correct) awaitingNext = true
  }

  const stars = starsForRun(run)
  const review: LevelReview = {
    completed: true,
    points: run.points,
    stars,
    items: [...reviewMap.values()].sort((a, b) => a.questionIndex - b.questionIndex),
  }

  try {
    const recRef = doc(firestore, 'users', uid, 'levelRecords', `${module}_${level}`)
    const existingSnap = await getDoc(recRef)
    const existing = existingSnap.exists() ? existingSnap.data() : null
    const prevPoints = Number(existing?.points ?? 0)
    const prevStars = Number(existing?.stars ?? 0)
    const bestPoints = Math.max(prevPoints, run.points)
    const bestStars = Math.max(prevStars, stars)
    const added = bestPoints - prevPoints

    await setDoc(recRef, {
      module,
      level,
      points: bestPoints,
      passed: true,
      stars: bestStars,
      review,
      updatedAt: new Date().toISOString(),
    })

    await deleteDoc(doc(firestore, 'users', uid, 'questDrafts', `${module}_${level}`)).catch(() => {})

    const records = await fetchUserRecords(uid)
    return {
      record: { points: bestPoints, passed: true, stars: bestStars, review },
      computed: { points: run.points, stars, added, review },
      records,
    }
  } catch (err) {
    throw mapFirebaseError(err, 'Could not save your score right now.')
  }
}
