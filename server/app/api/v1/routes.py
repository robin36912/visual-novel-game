from datetime import datetime
import uuid
from typing import List, Optional

from fastapi import APIRouter, Request, status
from fastapi.responses import JSONResponse

from .schemas import LeadCreate, Lead

api_router = APIRouter()

# In-memory store for demo; replace with DB persistence.
LEADS: List[Lead] = []


@api_router.get("/health", tags=["health"])
async def api_health():
    return {"ok": True}


@api_router.post("/leads", response_model=Lead, status_code=status.HTTP_201_CREATED, tags=["leads"])
async def create_lead(payload: LeadCreate, request: Request):
    lead = Lead(
        id=str(uuid.uuid4()),
        created_at=datetime.utcnow(),
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        state=payload.state,
        service=payload.service,
        source=payload.source or str(request.headers.get("referer") or request.url.path),
        consent=payload.consent,
    )
    LEADS.append(lead)
    return JSONResponse(content=lead.model_dump(), status_code=status.HTTP_201_CREATED)


@api_router.get("/leads", response_model=List[Lead], tags=["leads"])
async def list_leads(limit: int = 100, offset: int = 0):
    return LEADS[offset : offset + limit]