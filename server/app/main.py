import logging
import time
from typing import Callable

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .core.config import Settings, get_settings
from .middleware import add_correlation_id
from .api.v1.routes import api_router
from .scheduler import scheduler_service

settings: Settings = get_settings()

# Sentry (optional)
try:
    if settings.sentry_dsn:
        import sentry_sdk
        from sentry_sdk.integrations.asgi import SentryAsgiMiddleware
        from sentry_sdk.integrations.logging import LoggingIntegration

        sentry_logging = LoggingIntegration(level=logging.INFO, event_level=logging.ERROR)
        sentry_sdk.init(dsn=settings.sentry_dsn, environment=settings.environment, integrations=[sentry_logging])
except Exception as e:
    logging.getLogger(__name__).warning("Sentry init failed: %s", e)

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
        getattr(request.state, "correlation_id", "-"),
    )
    return response

@app.on_event("startup")
async def _startup():
    scheduler_service.start(app)

@app.on_event("shutdown")
async def _shutdown():
    scheduler_service.shutdown()

# Health
@app.get("/health", tags=["health"])
async def health():
    return {"ok": True}

# API v1
app.include_router(api_router, prefix="/api/v1")