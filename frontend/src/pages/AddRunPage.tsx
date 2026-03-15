import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { createRun, getRun, updateRun } from '../lib/api'
import type { Run } from '../types/api'
import { formatPace, toDateInputValue } from '../lib/format'
import { getTelegramWebApp } from '../lib/telegram'

function runToForm(run: Run) {
  const m = Math.floor(run.duration_seconds / 60)
  const s = run.duration_seconds % 60
  return { date: run.date, distance: String(run.distance_km), minutes: String(m), seconds: String(s), note: run.note ?? '' }
}

export default function AddRunPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const editRun = location.state?.run as Run | undefined
  const editId = searchParams.get('edit')
  const [runId, setRunId] = useState<number | null>((editRun?.id ?? (editId ? parseInt(editId, 10) : null)) ?? null)
  const [date, setDate] = useState(() => (editRun ? editRun.date : toDateInputValue(new Date())))
  const [distance, setDistance] = useState(editRun ? String(editRun.distance_km) : '')
  const [minutes, setMinutes] = useState(editRun ? String(Math.floor(editRun.duration_seconds / 60)) : '')
  const [seconds, setSeconds] = useState(editRun ? String(editRun.duration_seconds % 60) : '')
  const [note, setNote] = useState(editRun?.note ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prefillDone, setPrefillDone] = useState(!!editRun)

  useEffect(() => {
    if (prefillDone || !editId || editRun) return
    const id = parseInt(editId, 10)
    if (!Number.isFinite(id)) return
    getRun(id)
      .then((run: Run) => {
        setRunId(run.id)
        const f = runToForm(run)
        setDate(f.date)
        setDistance(f.distance)
        setMinutes(f.minutes)
        setSeconds(f.seconds)
        setNote(f.note)
      })
      .catch(() => setError('Не удалось загрузить пробежку'))
      .finally(() => setPrefillDone(true))
  }, [editId, editRun, prefillDone])

  const dist = parseFloat(distance.replace(',', '.')) || 0
  const totalSeconds = (parseInt(minutes, 10) || 0) * 60 + (parseInt(seconds, 10) || 0)
  const pace = dist > 0 && totalSeconds > 0 ? totalSeconds / dist : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (dist <= 0 || totalSeconds < 0) {
      setError('Укажите дистанцию и время')
      return
    }
    setLoading(true)
    setError(null)
    const payload = { date, distance_km: dist, duration_seconds: totalSeconds, note: note.trim() || undefined }
    try {
      if (runId != null) {
        await updateRun(runId, payload)
        const tg = getTelegramWebApp()
        if (tg?.showAlert) tg.showAlert('Пробежка изменена!')
      } else {
        await createRun(payload)
        const tg = getTelegramWebApp()
        if (tg?.showAlert) tg.showAlert('Пробежка добавлена!')
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка сохранения')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-semibold text-tg-text mb-6">
        {runId != null ? 'Изменить пробежку' : 'Добавить пробежку'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-tg-hint mb-1">Дата</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl bg-tg-secondary px-4 py-3 text-tg-text border border-white/10 focus:border-tg-link outline-none"
          />
        </div>

        <div>
          <label className="block text-sm text-tg-hint mb-1">Дистанция (км)</label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="5.2"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            className="w-full rounded-xl bg-tg-secondary px-4 py-3 text-tg-text border border-white/10 focus:border-tg-link outline-none"
          />
        </div>

        <div>
          <label className="block text-sm text-tg-hint mb-1">Время (мин и сек)</label>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              placeholder="25"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="flex-1 rounded-xl bg-tg-secondary px-4 py-3 text-tg-text border border-white/10 focus:border-tg-link outline-none"
            />
            <input
              type="number"
              min={0}
              max={59}
              placeholder="30"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              className="flex-1 rounded-xl bg-tg-secondary px-4 py-3 text-tg-text border border-white/10 focus:border-tg-link outline-none"
            />
          </div>
        </div>

        {pace != null && (
          <p className="text-sm text-tg-hint">
            Темп: <span className="text-tg-text font-medium">{formatPace(pace)} /км</span>
          </p>
        )}

        <div>
          <label className="block text-sm text-tg-hint mb-1">Заметка (необязательно)</label>
          <input
            type="text"
            placeholder="Утро, парк"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl bg-tg-secondary px-4 py-3 text-tg-text border border-white/10 focus:border-tg-link outline-none"
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl py-3 bg-tg-button text-tg-button-text font-medium disabled:opacity-50"
        >
          {loading ? 'Сохранение…' : 'Сохранить'}
        </button>
      </form>
    </div>
  )
}
