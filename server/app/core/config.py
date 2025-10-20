from functools import lru_cache
from typing import List

from pydantic import BaseModel, field_validator
import os


class Settings(BaseModel):
    cors_allow_origins: List[str] = ["http://localhost:3000", "http://localhost:8000"]
    environment: str = os.getenv("ENV", "development")
    database_url: str = os.getenv("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/liquetax")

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