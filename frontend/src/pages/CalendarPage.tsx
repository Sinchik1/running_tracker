import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteRun, getCalendar, getRuns } from '../lib/api'
import type { Run } from '../types/api'
import { formatDate, formatDistance, formatPace } from '../lib/format'
import { getTelegramWebApp } from '../lib/telegram'
import ApiError from '../components/ApiError'
import ConfirmModal from '../components/ConfirmModal'
import { ListSkeleton } from '../components/LoadingSkeleton'

const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export default function CalendarPage() {
  const navigate = useNavigate()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [runDates, setRunDates] = useState<string[]>([])
  const [runs, setRuns] = useState<Run[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmDeleteRun, setConfirmDeleteRun] = useState<Run | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const loadMonth = useCallback(() => {
    setError(null)
    setLoading(true)
    const firstDay = new Date(year, month - 1, 1)
    const lastDay = new Date(year, month, 0)
    const from = firstDay.toISOString().slice(0, 10)
    const to = lastDay.toISOString().slice(0, 10)
    Promise.all([
      getCalendar(year, month).then((r) => setRunDates(r.run_dates)),
      getRuns({ from_date: from, to_date: to }).then(setRuns),
    ]).catch(() => setError('Сервер временно недоступен. Проверьте интернет.')).finally(() => setLoading(false))
  }, [year, month])

  useEffect(() => {
    loadMonth()
  }, [loadMonth])

  const handleDelete = useCallback(async (run: Run) => {
    if (deletingId != null) return
    setDeletingId(run.id)
    setConfirmDeleteRun(null)
    try {
      await deleteRun(run.id)
      setRuns((prev) => prev.filter((r) => r.id !== run.id))
      loadMonth()
      getTelegramWebApp()?.showAlert?.('Пробежка удалена')
    } catch (e) {
      getTelegramWebApp()?.showAlert?.(e instanceof Error ? e.message : 'Ошибка удаления')
    } finally {
      setDeletingId(null)
    }
  }, [deletingId, loadMonth])

  const runDateSet = new Set(runDates)
  const first = new Date(year, month - 1, 1)
  const last = new Date(year, month, 0)
  const startPad = (first.getDay() + 6) % 7
  const daysInMonth = last.getDate()
  const totalCells = startPad + daysInMonth
  const rows = Math.ceil(totalCells / 7)

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12)
      setYear((y) => y - 1)
    } else setMonth((m) => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) {
      setMonth(1)
      setYear((y) => y + 1)
    } else setMonth((m) => m + 1)
  }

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
      <h1 className="text-xl font-semibold text-tg-text">Календарь</h1>

      <section className="rounded-2xl bg-tg-secondary p-4">
        <div className="flex items-center justify-between mb-4">
          <button type="button" onClick={prevMonth} className="p-2 text-tg-link">
            ←
          </button>
          <h2 className="font-medium">
            {MONTHS[month - 1]} {year}
          </h2>
          <button type="button" onClick={nextMonth} className="p-2 text-tg-link">
            →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-tg-hint py-1">
              {d}
            </div>
          ))}
          {Array.from({ length: startPad }, (_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const hasRun = runDateSet.has(dateStr)
            return (
              <div
                key={day}
                className={`py-2 rounded-lg ${
                  hasRun ? 'bg-tg-link text-white font-medium' : 'text-tg-text'
                }`}
              >
                {day}
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-tg-hint mb-2">Пробежки в этом месяце</h2>
        {loading && <ListSkeleton count={5} />}
        {error && <ApiError message={error} onRetry={loadMonth} />}
        {!loading && !error && (
        <ul className="space-y-2">
          {runs.length === 0 && (
            <li className="text-tg-hint text-sm py-4">Нет пробежек</li>
          )}
          {runs.map((run) => (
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
                onClick={() => setConfirmDeleteRun(run)}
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
    </div>
  )
}
