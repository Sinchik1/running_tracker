"""Stats and forecast schemas."""
from pydantic import BaseModel


class GoalForecast(BaseModel):
    projected_km_end_of_year: float
    needed_km_per_week: float
    on_track: bool
    days_left_in_year: int


class StatsResponse(BaseModel):
    total_km: float
    total_runs: int
    run_days: int
    goal_km: float
    goal_progress_percent: float
    average_pace_seconds_per_km: float | None
    current_streak_days: int
    longest_streak_days: int
    weekly_km: float
    monthly_km: float
    forecast: GoalForecast
