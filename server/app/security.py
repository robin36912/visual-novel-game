from datetime import datetime, timedelta, timezone
from typing import Dict, Any
import jwt
from passlib.context import CryptContext

from .core.config import get_settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    if not hashed:
        return False
    return pwd_context.verify(plain, hashed)


def create_tokens(sub: str, extra: Dict[str, Any] | None = None) -> dict:
    """
    Returns dict with access_token, refresh_token, token_type.
    """
    settings = get_settings()
    now = datetime.now(tz=timezone.utc)

    base_claims = {"sub": sub, "iat": int(now.timestamp())}
    if extra:
        base_claims.update(extra)

    access_exp = now + timedelta(minutes=settings.access_token_minutes)
    refresh_exp = now + timedelta(days=settings.refresh_token_days)

    access = base_claims | {"exp": int(access_exp.timestamp()), "type": "access"}
    refresh = base_claims | {"exp": int(refresh_exp.timestamp()), "type": "refresh"}

    access_token = jwt.encode(access, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    refresh_token = jwt.encode(refresh, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}


def decode_token(token: str) -> dict:
    settings = get_settings()
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])