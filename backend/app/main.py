"""FastAPI application entry point."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text

from app.database import Base, engine
from app.models import User, Run  # noqa: F401 — register models with Base
from app.api.v1.router import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create tables on startup and add goal_km to users if missing."""
    Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        result = conn.execute(text("PRAGMA table_info(users)"))
        columns = [row[1] for row in result]
        if "goal_km" not in columns:
            conn.execute(text("ALTER TABLE users ADD COLUMN goal_km REAL DEFAULT 1000"))
            conn.commit()
    yield
    # shutdown if needed


app = FastAPI(
    title="Running Tracker API",
    description="Backend for Telegram Mini App — runs, stats, calendar, leaderboard",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router)


@app.get("/health")
def health():
    return {"status": "ok"}
