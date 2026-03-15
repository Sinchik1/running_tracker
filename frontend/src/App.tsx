import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { getStoredUserId, registerUser } from './lib/api'
import { getTelegramUser, getTelegramWebApp } from './lib/telegram'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import AddRunPage from './pages/AddRunPage'
import CalendarPage from './pages/CalendarPage'
import StatsPage from './pages/StatsPage'
import LeaderboardPage from './pages/LeaderboardPage'

function AppInner() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const tg = getTelegramWebApp()
    if (tg) {
      tg.ready()
      tg.expand()
    }

    const uid = getStoredUserId()
    if (uid != null) {
      setReady(true)
      return
    }

    const tu = getTelegramUser()
    if (tu) {
      registerUser(
        tu.id,
        tu.username ?? undefined,
        tu.first_name ?? undefined,
        tu.last_name ?? undefined,
      )
        .then(() => setReady(true))
        .catch((e) => setError(e.message))
      return
    }

    // Dev in browser without Telegram: register mock user
    if (import.meta.env.DEV) {
      registerUser(999, 'dev', 'Dev', undefined)
        .then(() => setReady(true))
        .catch(() => setReady(true))
      return
    }

    setReady(true)
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-tg-bg text-tg-text">
        <p className="text-red-400">Ошибка: {error}</p>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-tg-bg text-tg-text">
        <p className="text-tg-hint">Загрузка…</p>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="add" element={<AddRunPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  )
}
