"""Leaderboard API."""
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.leaderboard import LeaderboardEntry, LeaderboardResponse
from app.services.leaderboard_service import LeaderboardService

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])


@router.get("", response_model=LeaderboardResponse)
def get_leaderboard(
    db: Annotated[Session, Depends(get_db)],
    year: int | None = Query(None, description="Year (default: current)"),
    limit: int = Query(50, ge=1, le=100),
):
    """Leaderboard by total distance for the year. No auth required (public ranking)."""
    entries = LeaderboardService.get_leaderboard(db, year=year, limit=limit)
    from datetime import date
    year = year or date.today().year
    return LeaderboardResponse(
        year=year,
        entries=[LeaderboardEntry(**e) for e in entries],
    )
