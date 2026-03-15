"""Run schemas."""
from datetime import date, datetime

from pydantic import BaseModel, Field


class RunCreate(BaseModel):
    date: date
    distance_km: float = Field(..., gt=0)
    duration_seconds: int = Field(..., ge=0)
    note: str | None = None


class RunResponse(BaseModel):
    id: int
    user_id: int
    date: date
    distance_km: float
    duration_seconds: int
    pace_seconds_per_km: float | None
    note: str | None
    created_at: datetime

    class Config:
        from_attributes = True
