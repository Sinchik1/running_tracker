// In dev: relative URL so Vite proxies /api -> http://127.0.0.1:8000 (see vite.config.ts).
// In prod or custom URL: set VITE_API_BASE (e.g. https://api.example.com).
const API_BASE = (import.meta.env.VITE_API_BASE ?? '') + '/api/v1'

function getUserId(): number | null {
  const raw = localStorage.getItem('running_tracker_user_id')
  if (raw == null) return null
  const n = parseInt(raw, 10)
  return Number.isFinite(n) ? n : null
}

function headers(): HeadersInit {
  const h: Record<string, string> = { 'Content-Type': 'application/json' }
  const initData = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData : undefined
  if (initData) {
    h['X-Telegram-Init-Data'] = initData
  } else {
    const uid = getUserId()
    if (uid != null) h['X-User-Id'] = String(uid)
  }
  return h
}

export async function registerUser(telegram_user_id: number, username?: string, first_name?: string, last_name?: string) {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      telegram_user_id,
      username: username ?? null,
      first_name: first_name ?? null,
      last_name: last_name ?? null,
    }),
  })
  if (!res.ok) throw new Error(await res.text())
  const user = await res.json()
  localStorage.setItem('running_tracker_user_id', String(user.id))
  return user
}

export function getStoredUserId(): number | null {
  return getUserId()
}

export async function getCurrentUser(): Promise<{
  id: number
  goal_km: number
  [key: string]: unknown
}> {
  const res = await fetch(`${API_BASE}/users/me`, { headers: headers() })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function updateGoal(goal_km: number): Promise<void> {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: 'PATCH',
    headers: headers(),
    body: JSON.stringify({ goal_km }),
  })
  if (!res.ok) throw new Error(await res.text())
}

export async function createRun(data: { date: string; distance_km: number; duration_seconds: number; note?: string }) {
  const res = await fetch(`${API_BASE}/runs`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getRun(id: number) {
  const res = await fetch(`${API_BASE}/runs/${id}`, { headers: headers() })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function updateRun(id: number, data: { date: string; distance_km: number; duration_seconds: number; note?: string }) {
  const res = await fetch(`${API_BASE}/runs/${id}`, {
    method: 'PATCH',
    headers: headers(),
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getRuns(params?: { from_date?: string; to_date?: string }) {
  const q = new URLSearchParams()
  if (params?.from_date) q.set('from_date', params.from_date)
  if (params?.to_date) q.set('to_date', params.to_date)
  const url = `${API_BASE}/runs${q.toString() ? `?${q}` : ''}`
  const res = await fetch(url, { headers: headers() })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function deleteRun(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/runs/${id}`, {
    method: 'DELETE',
    headers: headers(),
  })
  if (!res.ok) throw new Error(await res.text())
}

export async function getStats(year?: number) {
  const url = year != null ? `${API_BASE}/stats?year=${year}` : `${API_BASE}/stats`
  const res = await fetch(url, { headers: headers() })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getCalendar(year: number, month: number) {
  const res = await fetch(`${API_BASE}/calendar?year=${year}&month=${month}`, { headers: headers() })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getLeaderboard(year?: number, limit?: number) {
  const q = new URLSearchParams()
  if (year != null) q.set('year', String(year))
  if (limit != null) q.set('limit', String(limit))
  const url = `${API_BASE}/leaderboard${q.toString() ? `?${q}` : ''}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
