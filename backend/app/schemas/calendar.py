"""Calendar schema."""
from datetime import date

from pydantic import BaseModel


class CalendarResponse(BaseModel):
    year: int
    month: int
    run_dates: list[date]
