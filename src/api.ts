import type { Module } from './quest-data'
import type { LevelReview, QuestDraft, QuestDraftEntry, QuestEvent, Records } from './Quest'

export type User = {
  id: number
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

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    })
  } catch {
    throw new ApiError('You appear to be offline or the server could not be reached.', 0)
  }

  let data: Record<string, unknown> = {}
  try {
    data = (await response.json()) as Record<string, unknown>
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const message = typeof data.error === 'string' ? data.error : 'Something went wrong. Please try again.'
    const field = typeof data.field === 'string' ? data.field : undefined
    throw new ApiError(message, response.status, field)
  }

  return data as T
}

export function getAuthConfig() {
  return apiFetch<{ googleEnabled: boolean }>('/api/auth/config')
}

export function getMe() {
  return apiFetch<{ user: User | null }>('/api/auth/me')
}

export function signup(payload: { name: string; email: string; password: string }) {
  return apiFetch<{ user: User }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function login(payload: { email: string; password: string }) {
  return apiFetch<{ user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function logout() {
  return apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
}

export function updateProfile(payload: { name: string; bio: string; photo: string }) {
  return apiFetch<{ user: User }>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function getProgress() {
  return apiFetch<{ records: Records; drafts: QuestDraftEntry[] }>('/api/progress')
}

export function saveDraftRemote(module: Module, level: number, draft: QuestDraft) {
  return apiFetch<{ ok: boolean }>('/api/quests/draft', {
    method: 'PUT',
    body: JSON.stringify({ module, level, draft }),
  })
}

export function deleteDraftRemote(module: Module, level: number) {
  return apiFetch<{ ok: boolean }>(`/api/quests/draft/${module}/${level}`, {
    method: 'DELETE',
  })
}

export function completeLevelRemote(module: Module, level: number, events: QuestEvent[], hintedQuestions: number[]) {
  return apiFetch<{
    record: { points: number; passed: boolean; stars: number; review?: LevelReview }
    computed: { points: number; stars: number; added: number; review: LevelReview }
    records: Records
  }>('/api/quests/complete', {
    method: 'POST',
    body: JSON.stringify({ module, level, events, hintedQuestions }),
  })
}
