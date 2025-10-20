import logging
import time
import uuid
from typing import Callable

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .core.config import Settings, get_settings
from .middleware import add_correlation_id
from .api.v1.routes import api_router

settings: Settings = get_settings()

app = FastAPI(
    title="Liquetax API",
    version="1.0.0",
    docs_url="/docs",
    openapi_url="/openapi.json",
)

# CORS - allow local dev by default; tighten in prod
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Correlation ID middleware
app.middleware("http")(add_correlation_id)

# Simple request timing logger
@app.middleware("http")
async def add_timing(request: Request, call_next: Callable):
    start = time.perf_counter()
    response: Response = await call_next(request)
    duration_ms = (time.perf_counter() - start) * 1000
    logging.getLogger("uvicorn.access").info(
        "path=%s status=%s duration_ms=%.2f cid=%s",
        request.url.path,
        response.status_code,
        duration_ms,
        request.state.correlation_id,
    )
    return response

# Health
@app.get("/health", tags=["health"])
async def health():
    return {"ok": True}

# API v1
app.include_router(api_router, prefix="/api/v1")