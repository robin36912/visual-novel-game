from functools import lru_cache
from typing import List

from pydantic import BaseModel, field_validator
import os


class Settings(BaseModel):
    cors_allow_origins: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    environment: str = os.getenv("ENV", "development")
    database_url: str = os.getenv("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/liquetax")

    jwt_secret: str = os.getenv("JWT_SECRET", "dev-secret-change-me")
    jwt_algorithm: str = os.getenv("JWT_ALG", "HS256")
    access_token_minutes: int = int(os.getenv("ACCESS_TOKEN_MINUTES", "30"))
    refresh_token_days: int = int(os.getenv("REFRESH_TOKEN_DAYS", "14"))

    # Exports
    export_dir: str = os.getenv("EXPORT_DIR", "server/exports")
    sheets_webhook: str = os.getenv("SHEETS_WEBHOOK", "")

    # Razorpay
    razorpay_key_id: str = os.getenv("RAZORPAY_KEY_ID", "")
    razorpay_key_secret: str = os.getenv("RAZORPAY_KEY_SECRET", "")
    razorpay_webhook_secret: str = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")

    # Sentry
    sentry_dsn: str = os.getenv("SENTRY_DSN", "")

    # Backups
    backup_enabled: bool = os.getenv("BACKUP_ENABLED", "0") == "1"

    @field_validator("cors_allow_origins", mode="before")
    @classmethod
    def parse_cors(cls, v):
        env = os.getenv("CORS_ALLOW_ORIGINS")
        if env:
            return [s.strip() for s in env.split(",") if s.strip()]
        return v


@lru_cache()
def get_settings() -> Settings:
    return Settings()