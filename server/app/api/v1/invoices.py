import json
import logging
from datetime import datetime
from typing import List, Optional

import razorpay
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.deps import get_db
from app.models import Invoice, Tenant, PaymentLog
from .schemas import InvoiceCreate, InvoiceOut, PayInitResponse

log = logging.getLogger(__name__)
settings = get_settings()
client: Optional[razorpay.Client] = None
if settings.razorpay_key_id and settings.razorpay_key_secret:
    client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))

router = APIRouter(prefix="/invoices", tags=["invoices"])


def _tenant(db: Session) -> Tenant:
    t = db.execute(select(Tenant).limit(1)).scalars().first()
    if not t:
        t = Tenant(name="Default Tenant")
        db.add(t)
        db.commit()
        db.refresh(t)
    return t


@router.post("", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def create_invoice(payload: InvoiceCreate, db: Session = Depends(get_db)):
    t = _tenant(db)
    inv = Invoice(
        tenant_id=t.id,
        client_id=payload.client_id,
        amount=payload.amount,
        currency=payload.currency,
        status="unpaid",
        created_at=datetime.utcnow(),
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return InvoiceOut(
        id=inv.id,
        amount=inv.amount,
        currency=inv.currency,
        status=inv.status,
        razorpay_order_id=inv.razorpay_order_id,
        receipt_no=inv.receipt_no,
        pdf_url=inv.pdf_url,
        created_at=inv.created_at,
        paid_at=inv.paid_at,
    )


@router.get("", response_model=List[InvoiceOut])
def list_invoices(db: Session = Depends(get_db), limit: int = 100, offset: int = 0):
    rows = db.execute(select(Invoice).offset(offset).limit(limit)).scalars().all()
    return [
        InvoiceOut(
            id=r.id,
            amount=r.amount,
            currency=r.currency,
            status=r.status,
            razorpay_order_id=r.razorpay_order_id,
            receipt_no=r.receipt_no,
            pdf_url=r.pdf_url,
            created_at=r.created_at,
            paid_at=r.paid_at,
        )
        for r in rows
    ]


@router.post("/{invoice_id}/pay", response_model=PayInitResponse)
def init_payment(invoice_id: str, db: Session = Depends(get_db)):
    if not client:
        raise HTTPException(status_code=503, detail="Razorpay not configured")
    inv = db.get(Invoice, invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.status == "paid" and inv.razorpay_order_id:
        return PayInitResponse(
            razorpay_order_id=inv.razorpay_order_id,
            amount=inv.amount,
            currency=inv.currency,
            key_id=settings.razorpay_key_id,
            invoice_id=inv.id,
        )
    # Create or recreate an order in Razorpay
    order = client.order.create(
        dict(amount=inv.amount, currency=inv.currency, payment_capture=1, notes={"invoice_id": inv.id})
    )
    inv.razorpay_order_id = order.get("id")
    db.add(inv)
    db.commit()
    return PayInitResponse(
        razorpay_order_id=inv.razorpay_order_id,
        amount=inv.amount,
        currency=inv.currency,
        key_id=settings.razorpay_key_id,
        invoice_id=inv.id,
    )


@router.post("/webhook")
async def webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    sig = request.headers.get("x-razorpay-signature", "")
    event = request.headers.get("x-razorpay-event-id", "") or "unknown"
    ok = False
    try:
        if not settings.razorpay_webhook_secret:
            raise ValueError("Webhook secret not set")
        razorpay.Utility.verify_webhook_signature(
            body.decode("utf-8"), sig, settings.razorpay_webhook_secret
        )
        ok = True
    except Exception as e:
        log.warning("Webhook signature invalid: %s", e)

    payload = {}
    try:
        payload = json.loads(body.decode("utf-8"))
    except Exception:
        pass

    # Log and attempt to mark as paid if captured
    inv_id = None
    r_order = None
    try:
        payload_order = payload.get("payload", {}).get("payment", {}).get("entity", {})
        r_order = payload_order.get("order_id")
        status_pay = payload_order.get("status")
        notes = payload_order.get("notes") or {}
        inv_id = notes.get("invoice_id")
        if status_pay in {"captured", "authorized"} and inv_id:
            inv = db.get(Invoice, inv_id)
            if inv:
                inv.status = "paid"
                inv.paid_at = datetime.utcnow()
                inv.receipt_no = inv.receipt_no or f"RCT-{inv.id[:8].upper()}"
                # TODO: generate real receipt PDF and set inv.pdf_url
                db.add(inv)
                db.commit()
    except Exception as e:
        log.exception("Webhook processing error: %s", e)

    # Save log
    try:
        log_row = PaymentLog(
            invoice_id=inv_id or "unknown",
            provider_event=event,
            signature_ok=ok,
            payload=(body[:3900]).decode("utf-8", errors="ignore") if isinstance(body, (bytes, bytearray)) else str(payload),
        )
        db.add(log_row)
        db.commit()
    except Exception as e:
        log.warning("Failed to log payment event: %s", e)

    return JSONResponse({"ok": True, "order_id": r_order, "invoice_id": inv_id, "signature_ok": ok})