# Liquetax FastAPI Server (Scaffold)

Minimal FastAPI scaffold to support `/api/v1/leads` and health checks. Replace the in-memory store with PostgreSQL in Phase 2.

## Quick start (local)

1) Install dependencies
```
pip install -r server/requirements.txt
```

2) Run the API
```
uvicorn app.main:app --reload --port 8000 --app-dir server
```

3) Open docs
- Swagger UI: http://localhost:8000/docs
- Health: http://localhost:8000/health
- API Health: http://localhost:8000/api/v1/health

## Endpoints (v1)

- POST `/api/v1/leads` — create a lead (in-memory for now)
- GET `/api/v1/leads` — list leads
- GET `/health` — service health
- GET `/api/v1/health` — API health

## Docker

```
docker build -t liquetax-api ./server
docker run -p 8000:8000 liquetax-api
```

## Notes

- CORS is permissive for development. Tighten in production via environment.
- Correlation IDs (x-correlation-id) are added to responses for observability.
- Replace the in-memory `LEADS` with a repository backed by PostgreSQL (SQLAlchemy + Alembic) in the next phase.