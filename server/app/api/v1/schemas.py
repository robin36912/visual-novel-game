from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class LeadCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=32)
    state: str = Field(..., min_length=2, max_length=32)
    service: str = Field(..., min_length=2, max_length=64)
    source: Optional[str] = Field(default=None, max_length=256)
    consent: bool = True


class Lead(BaseModel):
    id: str
    created_at: datetime
    name: str
    email: EmailStr
    phone: str
    state: str
    service: str
    source: Optional[str]
    consent: bool