"""User registration and current user (for Telegram Mini App)."""
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas.user import UserCreate, UserResponse, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserResponse)
def register_user(data: UserCreate, db: Session = Depends(get_db)) -> User:
    """Create or return existing user by telegram_user_id. Use returned id as X-User-Id."""
    user = db.query(User).filter(User.telegram_user_id == data.telegram_user_id).first()
    if user:
        return user
    user = User(
        telegram_user_id=data.telegram_user_id,
        username=data.username,
        first_name=data.first_name,
        last_name=data.last_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/me", response_model=UserResponse)
def get_current_user_profile(user: Annotated[User, Depends(get_current_user)]):
    """Get current user profile (including goal_km)."""
    return user


@router.patch("/me", response_model=UserResponse)
def update_current_user(
    data: UserUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Update current user (e.g. goal_km)."""
    if data.goal_km is not None:
        user.goal_km = data.goal_km
        db.commit()
        db.refresh(user)
    return user
