from functools import lru_cache
from typing import List

from pydantic import BaseModel
import os


class Settings(BaseModel):
    cors_allow_origins: List[str] = ["http://localhost:3000", "http://localhost:8000", "*"]
    environment: str = os.getenv("ENV", "development")


@lru_cache()
def get_settings() -> Settings:
    return Settings()