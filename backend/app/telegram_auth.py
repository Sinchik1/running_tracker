"""Telegram WebApp initData validation (HMAC-SHA256 per Telegram docs)."""
import hmac
import hashlib
import json
import urllib.parse

from app.config import settings


def validate_init_data(init_data: str) -> bool:
    """
    Verify initData from Telegram.WebApp.initData.
    See: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
    """
    if not settings.telegram_bot_token or not init_data.strip():
        return False
    try:
        params = dict(urllib.parse.parse_qsl(init_data, keep_blank_values=True))
        received_hash = params.pop("hash", None)
        if not received_hash:
            return False
        data_check_string = "\n".join(
            f"{k}={v}" for k, v in sorted(params.items())
        )
        secret_key = hmac.new(
            b"WebAppData",
            settings.telegram_bot_token.encode(),
            hashlib.sha256,
        ).digest()
        calculated_hash = hmac.new(
            secret_key,
            data_check_string.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return hmac.compare_digest(calculated_hash, received_hash)
    except Exception:
        return False


def parse_user_from_init_data(init_data: str) -> dict | None:
    """
    Parse init_data query string and return the 'user' object (with id, username, etc.)
    or None if invalid/absent. Does NOT validate signature — call validate_init_data first.
    """
    try:
        params = dict(urllib.parse.parse_qsl(init_data, keep_blank_values=True))
        user_str = params.get("user")
        if not user_str:
            return None
        return json.loads(user_str)
    except (json.JSONDecodeError, TypeError):
        return None
