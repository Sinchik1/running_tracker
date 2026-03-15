import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteRun, getRuns, getStats, updateGoal } from '../lib/api'
import type { Run, Stats } from '../types/api'
import { formatDate, formatDistance, formatPace } from '../lib/format'
import { getTelegramWebApp } from '../lib/telegram'

const BOT_USERNAME = import.meta.env.VITE_BOT_USERNAME || 'RunSinBot'
import ApiError from '../components/ApiError'
import ConfirmModal from '../components/ConfirmModal'
import { ListSkeleton, PageSkeleton } from '../components/LoadingSkeleton'

const MIN_GOAL = 1
const MAX_GOAL = 9999

export default function HomePage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentRuns, setRecentRuns] = useState<Run[]>([])
  const [statsLoading, setStatsLoading] = useState(true)
  const [runsLoading, setRunsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [runsError, setRunsError] = useState<string | null>(null)
  const [confirmDeleteRun, setConfirmDeleteRun] = useState<Run | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [selectedGoal, setSelectedGoal] = useState<number>(1000)
  const [goalInput, setGoalInput] = useState<string>('1000')
  const [goalSaving, setGoalSaving] = useState(false)

  const loadStats = useCallback(() => {
    setStatsError(null)
    setStatsLoading(true)
    getStats()
      .then((s) => {
        setStats(s)
        const goal = s?.goal_km ?? 1000
        setSelectedGoal(goal)
        setGoalInput(String(Math.round(goal)))
      })
      .catch(() => setStatsError('Сервер временно недоступен. Проверьте интернет.'))
      .finally(() => setStatsLoading(false))
  }, [])
  const loadRuns = useCallback(() => {
    setRunsError(null)
    setRunsLoading(true)
    getRuns()
      .then((runs: Run[]) => setRecentRuns(runs.slice(0, 5)))
      .catch(() => setRunsError('Сервер временно недоступен. Проверьте интернет.'))
      .finally(() => setRunsLoading(false))
  }, [])

  useEffect(() => {
    loadStats()
    loadRuns()
  }, [loadStats, loadRuns])

  const handleDelete = useCallback(async (run: Run) => {
    if (deletingId != null) return
    setDeletingId(run.id)
    setConfirmDeleteRun(null)
    try {
      await deleteRun(run.id)
      setRecentRuns((prev) => prev.filter((r) => r.id !== run.id))
      loadStats()
      getTelegramWebApp()?.showAlert?.('Пробежка удалена')
    } catch (e) {
      getTelegramWebApp()?.showAlert?.(e instanceof Error ? e.message : 'Ошибка удаления')
    } finally {
      setDeletingId(null)
    }
  }, [deletingId, loadStats])

  const askDelete = useCallback((run: Run) => setConfirmDeleteRun(run), [])

  const handleGoalInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '')
    setGoalInput(raw)
    const n = parseInt(raw, 10)
    if (Number.isFinite(n) && n >= MIN_GOAL && n <= MAX_GOAL) setSelectedGoal(n)
  }, [])

  const handleSaveGoal = useCallback(async () => {
    if (goalSaving) return
    const goal = Math.max(MIN_GOAL, Math.min(MAX_GOAL, selectedGoal))
    setSelectedGoal(goal)
    setGoalInput(String(Math.round(goal)))
    setGoalSaving(true)
    try {
      await updateGoal(goal)
      const s = await getStats()
      setStats(s)
      getTelegramWebApp()?.showAlert?.('Цель сохранена')
    } catch (e) {
      getTelegramWebApp()?.showAlert?.(e instanceof Error ? e.message : 'Ошибка')
    } finally {
      setGoalSaving(false)
    }
  }, [selectedGoal, goalSaving])

  const goalForProgress = selectedGoal > 0 ? selectedGoal : (stats?.goal_km ?? 1000)
  const progress = stats
    ? Math.min(100, (stats.total_km / goalForProgress) * 100)
    : 0
  const remainingKm = stats && goalForProgress > stats.total_km
    ? (goalForProgress - stats.total_km).toFixed(1)
    : null

  return (
    <div className="space-y-6">
      {confirmDeleteRun && (
        <ConfirmModal
          message="Удалить эту пробежку?"
          confirmLabel="Удалить"
          cancelLabel="Отмена"
          danger
          onConfirm={() => handleDelete(confirmDeleteRun)}
          onCancel={() => setConfirmDeleteRun(null)}
        />
      )}
      <h1 className="text-xl font-semibold text-tg-text">Главная</h1>

      {statsLoading && <PageSkeleton />}
      {statsError && <ApiError message={statsError} onRetry={loadStats} />}
      {!statsLoading && !statsError && stats && (
        <>
      {/* Goal */}
      <section className="rounded-2xl bg-tg-secondary p-4">
        <div className="flex justify-between text-sm text-tg-hint mb-2">
          <span>Цель года</span>
          <span>
            {stats ? `${stats.total_km.toFixed(1)} / ${goalForProgress} км` : '—'}
          </span>
        </div>
        <div className="h-3 bg-black/20 rounded-full overflow-hidden mb-2">
          <div
            className="h-full bg-tg-link rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        {remainingKm != null && (
          <p className="text-sm text-tg-hint mb-4">
            Осталось до цели: <span className="text-tg-text font-medium">{remainingKm} км</span>
          </p>
        )}
        <div className="flex flex-wrap gap-2 items-center">
          <label className="text-sm text-tg-hint">Цель (км):</label>
          <input
            type="number"
            min={MIN_GOAL}
            max={MAX_GOAL}
            step={1}
            inputMode="numeric"
            value={goalInput}
            onChange={handleGoalInputChange}
            onBlur={() => {
              const n = parseInt(goalInput, 10)
              if (!Number.isFinite(n) || n < MIN_GOAL) {
                setGoalInput(String(selectedGoal))
                return
              }
              const clamped = Math.min(MAX_GOAL, n)
              setSelectedGoal(clamped)
              setGoalInput(String(clamped))
            }}
            className="w-24 rounded-lg bg-black/20 px-3 py-2 text-tg-text border border-white/10 focus:border-tg-link outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={handleSaveGoal}
            disabled={goalSaving}
            className="px-4 py-2 rounded-lg bg-tg-button text-tg-button-text text-sm font-medium disabled:opacity-50"
          >
            {goalSaving ? '…' : 'Сохранить'}
          </button>
        </div>
      </section>

      {/* Forecast */}
      {stats?.forecast && (
        <section className="rounded-2xl bg-tg-secondary p-4">
          <h2 className="text-sm font-medium text-tg-hint mb-2">Прогноз на конец года</h2>
          <p className="text-tg-text">
            По текущему темпу: <strong>{stats.forecast.projected_km_end_of_year.toFixed(0)} км</strong>
            {stats.forecast.on_track ? (
              <span className="text-green-400 ml-2">✓ в цели</span>
            ) : (
              <span className="text-amber-400 ml-2">
                Нужно ~{stats.forecast.needed_km_per_week.toFixed(1)} км/нед.
              </span>
            )}
          </p>
        </section>
      )}

      {/* Weekly / Monthly */}
      <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-tg-secondary p-4">
            <p className="text-xs text-tg-hint">За неделю</p>
            <p className="text-lg font-semibold">{stats.weekly_km.toFixed(1)} км</p>
          </div>
          <div className="rounded-2xl bg-tg-secondary p-4">
            <p className="text-xs text-tg-hint">За месяц</p>
            <p className="text-lg font-semibold">{stats.monthly_km.toFixed(1)} км</p>
          </div>
        </div>
        </>
      )}

      {/* Recent runs */}
      <section>
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-medium text-tg-hint">Последние пробежки</h2>
          <Link to="/add" className="text-sm text-tg-link">
            Добавить
          </Link>
        </div>
        {runsLoading && <ListSkeleton count={3} />}
        {runsError && <ApiError message={runsError} onRetry={loadRuns} />}
        {!runsLoading && !runsError && (
        <ul className="space-y-2">
          {recentRuns.length === 0 && (
            <li className="text-tg-hint text-sm py-4">Пока нет пробежек</li>
          )}
          {recentRuns.map((run) => (
            <li
              key={run.id}
              className="rounded-xl bg-tg-secondary p-3 flex justify-between items-center gap-2"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium">{formatDate(run.date)}</p>
                <p className="text-sm text-tg-hint">
                  {formatDistance(run.distance_km)} · {formatPace(run.pace_seconds_per_km)}/км
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/add', { state: { run } })}
                className="shrink-0 p-2 text-tg-hint hover:bg-white/10 rounded-lg"
                title="Изменить"
              >
                ✏️
              </button>
              <button
                type="button"
                onClick={() => askDelete(run)}
                disabled={deletingId === run.id}
                className="shrink-0 p-2 text-red-400 hover:bg-white/10 rounded-lg disabled:opacity-50"
                title="Удалить"
              >
                🗑
              </button>
            </li>
          ))}
        </ul>
        )}
      </section>

      <section className="rounded-2xl bg-tg-secondary p-4">
        <button
          type="button"
          onClick={() => getTelegramWebApp()?.openTelegramLink?.(`https://t.me/${BOT_USERNAME}`)}
          className="w-full py-3 rounded-xl border border-tg-link text-tg-link font-medium flex items-center justify-center gap-2"
        >
          <span>📤</span>
          Пригласить друга
        </button>
      </section>
    </div>
  )
}
