# Running Tracker — Backend

FastAPI backend for the Telegram Mini App running tracker.

## Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Run

```bash
uvicorn app.main:app --reload
```

API: http://127.0.0.1:8000  
Docs: http://127.0.0.1:8000/docs

## Auth

All endpoints except `POST /api/v1/users` and `GET /api/v1/leaderboard` require header:

- `X-User-Id: <id>` — internal user id (from `POST /api/v1/users`)

1. Call `POST /api/v1/users` with `telegram_user_id` (and optional name) to register or get user.
2. Use the returned `id` as `X-User-Id` in subsequent requests.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/v1/users | Register / get user (body: telegram_user_id, username?, first_name?, last_name?) |
| POST | /api/v1/runs | Add run (date, distance_km, duration_seconds, note?) — pace auto |
| GET | /api/v1/runs | List runs (query: from_date?, to_date?) |
| GET | /api/v1/stats | Stats + weekly/monthly km, streak, goal forecast (query: year?) |
| GET | /api/v1/calendar | Run dates for a month (query: year, month) |
| GET | /api/v1/leaderboard | Top users by distance (query: year?, limit?) |

## Env

Optional `.env`:

- `DATABASE_URL` — default `sqlite:///./running_tracker.db`
- `GOAL_KM_PER_YEAR` — default `1000`
