import csv
import logging
import os
from datetime import datetime
from typing import List, Dict, Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from .core.config import get_settings
from .models import Lead  # In future, add Invoice/Payment models


log = logging.getLogger(__name__)


def ensure_dir(path: str):
    os.makedirs(path, exist_ok=True)


def serialize_lead(row: Lead) -> Dict[str, Any]:
    return {
        "id": row.id,
        "created_at": row.created_at.isoformat(),
        "name": row.name,
        "email": row.email,
        "phone": row.phone,
        "state": row.state,
        "service": row.service,
        "source": row.source or "",
        "consent": bool(row.consent),
    }


def export_leads_csv(db: Session) -> str:
    settings = get_settings()
    ensure_dir(settings.export_dir)
    ts = datetime.utcnow().strftime("%Y%m%d")
    path = os.path.join(settings.export_dir, f"leads_{ts}.csv")

    rows = db.execute(select(Lead)).scalars().all()
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["id", "created_at", "name", "email", "phone", "state", "service", "source", "consent"],
        )
        writer.writeheader()
        for r in rows:
            writer.writerow(serialize_lead(r))
    log.info("Exported %s leads to %s", len(rows), path)
    return path


async def post_to_sheets_webhook(payload: Dict[str, Any], max_retries: int = 3) -> None:
    settings = get_settings()
    url = settings.sheets_webhook.strip()
    if not url:
        log.info("SHEETS_WEBHOOK not set; skipping Sheets export")
        return

    backoff = 1.5
    for attempt in range(1, max_retries + 1):
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.post(url, json=payload)
            if 200 <= resp.status_code < 300:
                log.info("Sheets webhook success (attempt %s)", attempt)
                return
            else:
                raise RuntimeError(f"status={resp.status_code} body={resp.text[:200]}")
        except Exception as e:
            log.warning("Sheets webhook attempt %s failed: %s", attempt, e)
            if attempt == max_retries:
                log.error("Sheets webhook failed after %s attempts", max_retries)
                return
            await _sleep(backoff)
            backoff *= 2


async def _sleep(seconds: float):
    # allow testing without importing asyncio at top-level
    import asyncio

    await asyncio.sleep(seconds)


async def export_leads_to_sheets(db: Session) -> None:
    rows = db.execute(select(Lead)).scalars().all()
    data = [serialize_lead(r) for r in rows]
    await post_to_sheets_webhook({"type": "leads_export", "count": len(data), "items": data})