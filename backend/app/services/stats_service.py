"""Statistics, streak, and forecast logic."""
from datetime import date, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Run


def _year_range(year: int) -> tuple[date, date]:
    start = date(year, 1, 1)
    end = date(year, 12, 31)
    return start, end


def _streak_from_sorted_dates(dates: list[date], up_to: date) -> int:
    """Consecutive days with runs ending on or before up_to (counting backwards)."""
    if not dates:
        return 0
    dates_set = set(dates)
    streak = 0
    d = up_to
    while d in dates_set:
        streak += 1
        d -= timedelta(days=1)
    return streak


def _longest_streak(dates: list[date]) -> int:
    """Longest consecutive run of calendar days with at least one run."""
    if not dates:
        return 0
    sorted_dates = sorted(set(dates))
    longest = 1
    current = 1
    for i in range(1, len(sorted_dates)):
        if (sorted_dates[i] - sorted_dates[i - 1]).days == 1:
            current += 1
        else:
            longest = max(longest, current)
            current = 1
    return max(longest, current)


class StatsService:
    @staticmethod
    def get_run_dates_in_range(
        db: Session, user_id: int, from_date: date, to_date: date
    ) -> list[date]:
        rows = (
            db.query(Run.date)
            .filter(
                Run.user_id == user_id,
                Run.date >= from_date,
                Run.date <= to_date,
            )
            .distinct()
            .all()
        )
        return [r[0] for r in rows]

    @staticmethod
    def get_stats(
        db: Session,
        user_id: int,
        year: int | None = None,
        goal_km: float | None = None,
    ) -> dict:
        year = year or date.today().year
        start, end = _year_range(year)
        today = date.today()
        if end > today:
            end = today

        if goal_km is None:
            goal_km = settings.goal_km_per_year

        # Totals for the year (up to today)
        total_result = (
            db.query(
                func.coalesce(func.sum(Run.distance_km), 0).label("total_km"),
                func.count(Run.id).label("total_runs"),
                func.count(func.distinct(Run.date)).label("run_days"),
                func.avg(Run.pace_seconds_per_km).label("avg_pace"),
            )
            .filter(Run.user_id == user_id, Run.date >= start, Run.date <= end)
            .one()
        )
        total_km = float(total_result.total_km)
        total_runs = int(total_result.total_runs)
        run_days = int(total_result.run_days)
        avg_pace = total_result.avg_pace
        average_pace_seconds_per_km = round(avg_pace, 2) if avg_pace is not None else None

        goal_km = settings.goal_km_per_year
        goal_progress_percent = round((total_km / goal_km) * 100, 2) if goal_km else 0

        # Weekly distance (current week Mon–Sun)
        week_start = today - timedelta(days=today.weekday())
        weekly_result = (
            db.query(func.coalesce(func.sum(Run.distance_km), 0))
            .filter(
                Run.user_id == user_id,
                Run.date >= week_start,
                Run.date <= today,
            )
            .scalar()
        )
        weekly_km = float(weekly_result)

        # Monthly distance (current month)
        month_start = date(today.year, today.month, 1)
        monthly_result = (
            db.query(func.coalesce(func.sum(Run.distance_km), 0))
            .filter(
                Run.user_id == user_id,
                Run.date >= month_start,
                Run.date <= today,
            )
            .scalar()
        )
        monthly_km = float(monthly_result)

        # Streaks (within the year)
        run_dates = StatsService.get_run_dates_in_range(db, user_id, start, end)
        current_streak_days = _streak_from_sorted_dates(run_dates, today)
        longest_streak_days = _longest_streak(run_dates)

        # Forecast
        if today.year == year:
            end_of_year = date(year, 12, 31)
            days_left = (end_of_year - today).days
            if days_left <= 0:
                projected_km_end_of_year = total_km
                needed_km_per_week = 0.0
                on_track = total_km >= goal_km
            else:
                days_elapsed = (today - start).days + 1
                if days_elapsed > 0:
                    km_per_day = total_km / days_elapsed
                    projected_km_end_of_year = round(
                        total_km + km_per_day * days_left, 2
                    )
                else:
                    projected_km_end_of_year = total_km
                remaining_km = max(0, goal_km - total_km)
                weeks_left = max(1, (days_left + 6) // 7)
                needed_km_per_week = round(remaining_km / weeks_left, 2)
                on_track = projected_km_end_of_year >= goal_km
        else:
            days_left = 0
            projected_km_end_of_year = total_km
            needed_km_per_week = 0.0
            on_track = total_km >= goal_km

        return {
            "total_km": round(total_km, 2),
            "total_runs": total_runs,
            "run_days": run_days,
            "goal_km": goal_km,
            "goal_progress_percent": goal_progress_percent,
            "average_pace_seconds_per_km": average_pace_seconds_per_km,
            "current_streak_days": current_streak_days,
            "longest_streak_days": longest_streak_days,
            "weekly_km": round(weekly_km, 2),
            "monthly_km": round(monthly_km, 2),
            "forecast": {
                "projected_km_end_of_year": projected_km_end_of_year,
                "needed_km_per_week": needed_km_per_week,
                "on_track": on_track,
                "days_left_in_year": days_left,
            },
        }
