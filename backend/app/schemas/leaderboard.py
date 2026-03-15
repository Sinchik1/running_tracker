"""Leaderboard schemas."""
from pydantic import BaseModel


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    display_name: str
    total_km: float
    run_count: int


class LeaderboardResponse(BaseModel):
    year: int
    entries: list[LeaderboardEntry]
