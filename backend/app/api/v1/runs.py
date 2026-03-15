"""Runs API."""
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas.run import RunCreate, RunResponse
from app.services.run_service import RunService

router = APIRouter(prefix="/runs", tags=["runs"])


@router.post("", response_model=RunResponse)
def create_run(
    data: RunCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Add a run. Pace is calculated automatically."""
    run = RunService.create_run(db, user, data)
    return run


@router.get("", response_model=list[RunResponse])
def list_runs(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    from_date: date | None = Query(None, description="Filter from date"),
    to_date: date | None = Query(None, description="Filter to date"),
):
    """List runs for the current user, optionally filtered by date range."""
    runs = RunService.list_runs(db, user.id, from_date=from_date, to_date=to_date)
    return runs


@router.get("/{run_id}", response_model=RunResponse)
def get_run(
    run_id: int,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get one run by id. Only the owner can read."""
    run = RunService.get_run(db, user.id, run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.patch("/{run_id}", response_model=RunResponse)
def update_run(
    run_id: int,
    data: RunCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Update a run. Only the owner can update. Pace is recalculated."""
    run = RunService.update_run(db, user.id, run_id, data)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.delete("/{run_id}", status_code=204)
def delete_run(
    run_id: int,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Delete a run. Only the owner can delete."""
    if not RunService.delete_run(db, user.id, run_id):
        raise HTTPException(status_code=404, detail="Run not found")
    return None
