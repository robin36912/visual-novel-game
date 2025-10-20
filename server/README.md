# Liquetax FastAPI Server (Scaffold)

FastAPI scaffold with PostgreSQL via SQLAlchemy and Alembic, correlation IDs, and CORS. Implements `/api/v1/leads` (DB-backed) and health checks.

## Quick start (local)

1) Install dependencies
```
pip install -r server/requirements.txt
```

2) Set environment (optional)
- Copy `.env.example` and set `DATABASE_URL` if not using defaults:
```
export DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/liquetax"
export CORS_ALLOW_ORIGINS="http://localhost:3000,http://localhost:8000"
```

3) Create DB schema (Alembic)
```
cd server
alembic upgrade head
cd ..
```

4) Run the API
```
uvicorn app.main:app --reload --port 8000 --app-dir server
```

5) Open docs
- Swagger UI: http://localhost:8000/docs
- Health: http://localhost:8000/health
- API Health: http://localhost:8000/api/v1/health

## Endpoints (v1)

- POST `/api/v1/leads` — create a lead (persisted)
- GET `/api/v1/leads` — list leads
- GET `/health` — service health
- GET `/api/v1/health` — API health

## Docker

```
docker build -t liquetax-api ./server
docker run -e DATABASE_URL="postgresql+psycopg://postgres:postgres@host.docker.internal:5432/liquetax" -p 8000:8000 liquetax-api
```

## Notes

- CORS is permissive for development. Tighten in production via environment.
- Correlation IDs (`x-correlation-id`) are added to responses for observability.
- Alembic migrations are located in `server/alembic`. Initial migration creates `tenants`, `users`, and `leads`.