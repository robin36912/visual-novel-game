from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models import User, Tenant
from .schemas import RegisterRequest, LoginRequest, TokenPair, RefreshRequest
from app.security import hash_password, verify_password, create_tokens, decode_token

router = APIRouter(prefix="/auth", tags=["auth"])


def _ensure_default_tenant(db: Session) -> Tenant:
    t = db.execute(select(Tenant).limit(1)).scalars().first()
    if not t:
        t = Tenant(name="Default Tenant")
        db.add(t)
        db.commit()
        db.refresh(t)
    return t


@router.post("/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    # Check existing
    existing = db.execute(select(User).where(User.email == payload.email)).scalars().first()
    if existing:
        raise HTTPException(status_code=409, detail="User already exists")

    tenant = _ensure_default_tenant(db)
    user = User(
        tenant_id=tenant.id,
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role="client",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return create_tokens(sub=user.id, extra={"role": user.role, "tenant_id": user.tenant_id})


@router.post("/login", response_model=TokenPair)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.execute(select(User).where(User.email == payload.email)).scalars().first()
    if not user or not verify_password(payload.password, user.hashed_password or ""):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return create_tokens(sub=user.id, extra={"role": user.role, "tenant_id": user.tenant_id})


@router.post("/refresh", response_model=TokenPair)
def refresh(payload: RefreshRequest):
    try:
        claims = decode_token(payload.refresh_token)
        if claims.get("type") != "refresh":
            raise ValueError("Not a refresh token")
        sub = claims.get("sub")
        role = claims.get("role")
        tenant_id = claims.get("tenant_id")
        return create_tokens(sub=sub, extra={"role": role, "tenant_id": tenant_id})
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


@router.post("/logout")
def logout():
    # Stateless JWT; instruct client to discard tokens.
    return {"ok": True}