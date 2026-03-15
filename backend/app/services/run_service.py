"""Run business logic."""
from datetime import date

from sqlalchemy.orm import Session

from app.models import Run, User
from app.schemas.run import RunCreate


def pace_seconds_per_km(distance_km: float, duration_seconds: int) -> float | None:
    """Compute pace in seconds per km. Returns None if distance is 0."""
    if distance_km <= 0:
        return None
    return round(duration_seconds / distance_km, 2)


class RunService:
    @staticmethod
    def create_run(db: Session, user: User, data: RunCreate) -> Run:
        pace = pace_seconds_per_km(data.distance_km, data.duration_seconds)
        run = Run(
            user_id=user.id,
            date=data.date,
            distance_km=data.distance_km,
            duration_seconds=data.duration_seconds,
            pace_seconds_per_km=pace,
            note=data.note,
        )
        db.add(run)
        db.commit()
        db.refresh(run)
        return run

    @staticmethod
    def list_runs(
        db: Session,
        user_id: int,
        from_date: date | None = None,
        to_date: date | None = None,
    ) -> list[Run]:
        q = db.query(Run).filter(Run.user_id == user_id)
        if from_date is not None:
            q = q.filter(Run.date >= from_date)
        if to_date is not None:
            q = q.filter(Run.date <= to_date)
        return q.order_by(Run.date.desc()).all()

    @staticmethod
    def update_run(db: Session, user_id: int, run_id: int, data: RunCreate) -> Run | None:
        """Update run if it belongs to user. Returns updated run or None."""
        run = db.query(Run).filter(Run.id == run_id, Run.user_id == user_id).first()
        if run is None:
            return None
        pace = pace_seconds_per_km(data.distance_km, data.duration_seconds)
        run.date = data.date
        run.distance_km = data.distance_km
        run.duration_seconds = data.duration_seconds
        run.pace_seconds_per_km = pace
        run.note = data.note
        db.commit()
        db.refresh(run)
        return run

    @staticmethod
    def get_run(db: Session, user_id: int, run_id: int) -> Run | None:
        """Get one run by id if it belongs to user."""
        return db.query(Run).filter(Run.id == run_id, Run.user_id == user_id).first()

    @staticmethod
    def delete_run(db: Session, user_id: int, run_id: int) -> bool:
        """Delete run if it belongs to user. Returns True if deleted."""
        run = db.query(Run).filter(Run.id == run_id, Run.user_id == user_id).first()
        if run is None:
            return False
        db.delete(run)
        db.commit()
        return True
