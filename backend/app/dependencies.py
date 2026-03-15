"""FastAPI dependencies."""
from typing import Annotated

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User
from app.telegram_auth import parse_user_from_init_data, validate_init_data


def get_current_user_id(
    db: Annotated[Session, Depends(get_db)],
    x_telegram_init_data: Annotated[str | None, Header(alias="X-Telegram-Init-Data")] = None,
    x_user_id: Annotated[int | None, Header(alias="X-User-Id")] = None,
) -> int:
    """
    Resolve current user id: if X-Telegram-Init-Data is present, validate initData,
    extract telegram_user_id, find or create user and return internal id.
    Otherwise require X-User-Id (dev fallback).
    """
    if x_telegram_init_data and x_telegram_init_data.strip():
        if not settings.telegram_bot_token:
            raise HTTPException(
                status_code=503,
                detail="TELEGRAM_BOT_TOKEN not configured",
            )
        if not validate_init_data(x_telegram_init_data):
            raise HTTPException(status_code=401, detail="Invalid initData")
        user_data = parse_user_from_init_data(x_telegram_init_data)
        if not user_data or "id" not in user_data:
            raise HTTPException(status_code=401, detail="Invalid initData: no user")
        telegram_user_id = int(user_data["id"])
        username = user_data.get("username")
        first_name = user_data.get("first_name")
        last_name = user_data.get("last_name")
        user = db.query(User).filter(User.telegram_user_id == telegram_user_id).first()
        if user:
            if username is not None or first_name is not None or last_name is not None:
                if username is not None:
                    user.username = username
                if first_name is not None:
                    user.first_name = first_name
                if last_name is not None:
                    user.last_name = last_name
                db.commit()
                db.refresh(user)
            return user.id
        user = User(
            telegram_user_id=telegram_user_id,
            username=username,
            first_name=first_name,
            last_name=last_name,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user.id

    if x_user_id is None:
        raise HTTPException(status_code=401, detail="X-User-Id or X-Telegram-Init-Data required")
    return x_user_id


def get_current_user(
    user_id: Annotated[int, Depends(get_current_user_id)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """Load current user by id. Raises 404 if not found."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user
