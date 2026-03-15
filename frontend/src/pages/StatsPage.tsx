import { useCallback, useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { getRuns, getStats } from '../lib/api'
import type { Run, Stats } from '../types/api'
import { formatPace } from '../lib/format'
import ApiError from '../components/ApiError'
import { PageSkeleton } from '../components/LoadingSkeleton'

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [runs, setRuns] = useState<Run[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    setLoading(true)
    const y = new Date().getFullYear()
    const to = new Date().toISOString().slice(0, 10)
    Promise.all([
      getStats().then(setStats),
      getRuns({ from_date: `${y}-01-01`, to_date: to }).then(setRuns),
    ]).catch(() => setError('Сервер временно недоступен. Проверьте интернет.')).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Group by month for chart
  const byMonth: Record<string, number> = {}
  runs.forEach((run) => {
    const month = run.date.slice(0, 7)
    byMonth[month] = (byMonth[month] ?? 0) + run.distance_km
  })
  const chartData = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, km]) => ({ month, km: Math.round(km * 10) / 10 }))

  const monthsRu: Record<string, string> = {
    '01': 'янв', '02': 'фев', '03': 'мар', '04': 'апр', '05': 'май', '06': 'июн',
    '07': 'июл', '08': 'авг', '09': 'сен', '10': 'окт', '11': 'ноя', '12': 'дек',
  }
  const chartDataWithLabel = chartData.map(({ month, km }) => ({
    month: monthsRu[month.slice(5, 7)] || month,
    km,
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-tg-text">Статистика</h1>

      {loading && <PageSkeleton />}
      {error && <ApiError message={error} onRetry={load} />}
      {!loading && !error && stats && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-tg-secondary p-4">
              <p className="text-xs text-tg-hint">Всего км</p>
              <p className="text-2xl font-bold">{stats.total_km.toFixed(1)}</p>
            </div>
            <div className="rounded-2xl bg-tg-secondary p-4">
              <p className="text-xs text-tg-hint">Пробежек</p>
              <p className="text-2xl font-bold">{stats.total_runs}</p>
            </div>
            <div className="rounded-2xl bg-tg-secondary p-4">
              <p className="text-xs text-tg-hint">Дней с бегом</p>
              <p className="text-2xl font-bold">{stats.run_days}</p>
            </div>
            <div className="rounded-2xl bg-tg-secondary p-4">
              <p className="text-xs text-tg-hint">Средний темп</p>
              <p className="text-2xl font-bold">{formatPace(stats.average_pace_seconds_per_km)}</p>
            </div>
          </div>

          <section className="rounded-2xl bg-tg-secondary p-4">
            <h2 className="text-sm font-medium text-tg-hint mb-4">Прогресс цели</h2>
            <div className="flex justify-between text-sm mb-2">
              <span>{stats.total_km.toFixed(0)} км</span>
              <span>{stats.goal_km} км</span>
            </div>
            <div className="h-3 bg-black/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-tg-link rounded-full"
                style={{ width: `${Math.min(100, stats.goal_progress_percent)}%` }}
              />
            </div>
            <p className="text-tg-hint text-sm mt-2">{stats.goal_progress_percent.toFixed(1)}%</p>
            {stats.total_km < stats.goal_km && (
              <p className="text-tg-hint text-sm mt-1">
                Осталось до цели: <span className="text-tg-text font-medium">{(stats.goal_km - stats.total_km).toFixed(1)} км</span>
              </p>
            )}
          </section>

          <section className="rounded-2xl bg-tg-secondary p-4">
            <h2 className="text-sm font-medium text-tg-hint mb-2">Серии</h2>
            <div className="flex gap-4">
              <div>
                <p className="text-2xl font-bold">{stats.current_streak_days}</p>
                <p className="text-xs text-tg-hint">текущая серия</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.longest_streak_days}</p>
                <p className="text-xs text-tg-hint">рекорд</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-tg-secondary p-4">
            <h2 className="text-sm font-medium text-tg-hint mb-2">Прогноз</h2>
            <p className="text-tg-text">
              К концу года: <strong>{stats.forecast.projected_km_end_of_year.toFixed(0)} км</strong>
              {stats.forecast.on_track ? (
                <span className="text-green-400 ml-2">✓ в цели</span>
              ) : (
                <span className="text-amber-400 ml-2">
                  Нужно {stats.forecast.needed_km_per_week.toFixed(1)} км/нед.
                </span>
              )}
            </p>
          </section>
        </>
      )}

      {chartDataWithLabel.length > 0 && (
        <section className="rounded-2xl bg-tg-secondary p-4">
          <h2 className="text-sm font-medium text-tg-hint mb-4">Км по месяцам</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDataWithLabel} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--tg-theme-hint-color)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--tg-theme-hint-color)', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--tg-theme-secondary-bg-color)',
                    border: 'none',
                    borderRadius: 8,
                  }}
                  formatter={(value: number) => [`${value} км`, 'Дистанция']}
                  labelFormatter={(label) => label}
                />
                <Bar dataKey="km" fill="var(--tg-theme-link-color)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  )
}
