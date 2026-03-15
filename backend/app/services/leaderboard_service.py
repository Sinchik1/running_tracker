"""Leaderboard logic."""
from datetime import date

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Run, User


class LeaderboardService:
    @staticmethod
    def get_leaderboard(
        db: Session,
        year: int | None = None,
        limit: int = 50,
    ) -> list[dict]:
        year = year or date.today().year
        start = date(year, 1, 1)
        end = date(year, 12, 31)

        subq = (
            db.query(
                Run.user_id,
                func.sum(Run.distance_km).label("total_km"),
                func.count(Run.id).label("run_count"),
            )
            .filter(Run.date >= start, Run.date <= end)
            .group_by(Run.user_id)
        ).subquery()

        q = (
            db.query(User, subq.c.total_km, subq.c.run_count)
            .join(subq, User.id == subq.c.user_id)
            .order_by(subq.c.total_km.desc())
            .limit(limit)
        )
        rows = q.all()

        result = []
        for rank, (user, total_km, run_count) in enumerate(rows, start=1):
            display_name = (
                user.first_name or user.username or f"User #{user.telegram_user_id}"
            )
            if user.last_name:
                display_name = f"{display_name} {user.last_name}".strip()
            result.append({
                "rank": rank,
                "user_id": user.id,
                "display_name": display_name,
                "total_km": round(float(total_km), 2),
                "run_count": int(run_count),
            })
        return result
