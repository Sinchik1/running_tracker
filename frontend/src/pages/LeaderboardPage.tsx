import { useEffect, useState } from 'react'
import { getLeaderboard, getStoredUserId } from '../lib/api'
import type { LeaderboardEntry } from '../types/api'

export default function LeaderboardPage() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const currentUserId = getStoredUserId()

  useEffect(() => {
    getLeaderboard(year).then((r) => setEntries(r.entries)).catch(console.error)
  }, [year])

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-tg-text">Рейтинг</h1>

      <div className="flex gap-2 items-center">
        <label className="text-sm text-tg-hint">Год:</label>
        <select
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value, 10))}
          className="rounded-xl bg-tg-secondary px-3 py-2 text-tg-text border border-white/10"
        >
          {[year - 1, year, year + 1].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <ul className="space-y-2">
        {entries.length === 0 && (
          <li className="text-tg-hint text-sm py-8 text-center">Пока никого в рейтинге</li>
        )}
        {entries.map((e) => (
          <li
            key={e.user_id}
            className={`rounded-xl p-3 flex items-center gap-3 ${
              e.user_id === currentUserId ? 'bg-tg-link/20 ring-1 ring-tg-link' : 'bg-tg-secondary'
            }`}
          >
            <span className="w-8 text-center font-bold text-tg-hint">#{e.rank}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{e.display_name}</p>
              <p className="text-sm text-tg-hint">{e.run_count} пробежек</p>
            </div>
            <p className="font-semibold text-tg-link">{e.total_km.toFixed(1)} км</p>
          </li>
        ))}
      </ul>
    </div>
  )
}