from datetime import datetime
from typing import List

from fastapi import APIRouter, Request, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from .schemas import LeadCreate, Lead
from app.deps import get_db
from app.models import Lead as LeadModel, Tenant
from .auth import router as auth_router
from .invoices import router as invoices_router

api_router = APIRouter()

# Mount sub-routers
api_router.include_router(auth_router)
api_router.include_router(invoices_router)


@api_router.get("/health", tags=["health"])
async def api_health():
    return {"ok": True}


def _ensure_default_tenant(db: Session) -> Tenant:
    # For demo, ensure a default tenant exists
    tenant = db.execute(select(Tenant).limit(1)).scalars().first()
    if not tenant:
        tenant = Tenant(name="Default Tenant", domain=None)
        db.add(tenant)
        db.commit()
        db.refresh(tenant)
    return tenant


@api_router.post("/leads", response_model=Lead, status_code=status.HTTP_201_CREATED, tags=["leads"])
async def create_lead(payload: LeadCreate, request: Request, db: Session = Depends(get_db)):
    tenant = _ensure_default_tenant(db)
    model = LeadModel(
        tenant_id=tenant.id,
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        state=payload.state,
        service=payload.service,
        source=payload.source or str(request.headers.get("referer") or request.url.path),
        consent=payload.consent,
        created_at=datetime.utcnow(),
    )
    db.add(model)
    db.commit()
    db.refresh(model)
    lead = Lead(
        id=model.id,
        created_at=model.created_at,
        name=model.name,
        email=model.email,
        phone=model.phone,
        state=model.state,
        service=model.service,
        source=model.source,
        consent=model.consent,
    )
    return JSONResponse(content=lead.model_dump(), status_code=status.HTTP_201_CREATED)


@api_router.get("/leads", response_model=List[Lead], tags=["leads"])
async def list_leads(limit: int = 100, offset: int = 0, db: Session = Depends(get_db)):
    rows = db.execute(select(LeadModel).offset(offset).limit(limit)).scalars().all()
    return [
        Lead(
            id=r.id,
            created_at=r.created_at,
            name=r.name,
            email=r.email,
            phone=r.phone,
            state=r.state,
            service=r.service,
            source=r.source,
            consent=r.consent,
        )
        for r in rows
    ]