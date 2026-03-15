"""User schemas."""
from datetime import datetime

from pydantic import BaseModel, field_validator


class UserCreate(BaseModel):
    telegram_user_id: int
    username: str | None = None
    first_name: str | None = None
    last_name: str | None = None


class UserUpdate(BaseModel):
    goal_km: float | None = None


class UserResponse(BaseModel):
    id: int
    telegram_user_id: int
    username: str | None
    first_name: str | None
    last_name: str | None
    goal_km: float = 1000
    created_at: datetime

    @field_validator("goal_km", mode="before")
    @classmethod
    def goal_default(cls, v):
        return v if v is not None else 1000

    class Config:
        from_attributes = True
