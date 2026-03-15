export interface User {
  id: number
  telegram_user_id: number
  username: string | null
  first_name: string | null
  last_name: string | null
  goal_km: number
  created_at: string
}

export interface Run {
  id: number
  user_id: number
  date: string
  distance_km: number
  duration_seconds: number
  pace_seconds_per_km: number | null
  note: string | null
  created_at: string
}

export interface RunCreate {
  date: string
  distance_km: number
  duration_seconds: number
  note?: string
}

export interface GoalForecast {
  projected_km_end_of_year: number
  needed_km_per_week: number
  on_track: boolean
  days_left_in_year: number
}

export interface Stats {
  total_km: number
  total_runs: number
  run_days: number
  goal_km: number
  goal_progress_percent: number
  average_pace_seconds_per_km: number | null
  current_streak_days: number
  longest_streak_days: number
  weekly_km: number
  monthly_km: number
  forecast: GoalForecast
}

export interface CalendarResponse {
  year: number
  month: number
  run_dates: string[]
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  display_name: string
  total_km: number
  run_count: number
}

export interface LeaderboardResponse {
  year: number
  entries: LeaderboardEntry[]
}
