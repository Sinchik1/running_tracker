"""Statistics API."""
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas.stats import StatsResponse
from app.services.stats_service import StatsService

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("", response_model=StatsResponse)
def get_stats(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    year: int | None = Query(None, description="Year (default: current)"),
):
    """Aggregated stats: total km, runs, goal progress, weekly/monthly distance, streak, forecast."""
    goal_km = getattr(user, "goal_km", None)
    data = StatsService.get_stats(db, user.id, year=year, goal_km=goal_km)
    return StatsResponse(**data)
