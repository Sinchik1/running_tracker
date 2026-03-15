"""Aggregate all v1 routes."""
from fastapi import APIRouter

from app.api.v1 import runs, stats, calendar, leaderboard, users

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(users.router)
api_router.include_router(runs.router)
api_router.include_router(stats.router)
api_router.include_router(calendar.router)
api_router.include_router(leaderboard.router)
