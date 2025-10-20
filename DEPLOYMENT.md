# Deployment Guide

This guide describes how to run the Liquetax Client Portal stack locally and how to prepare for staging/production.

## Local (Docker Compose)

Requirements:
- Docker / Docker Desktop
- (Optional) pg_dump if you want backups locally

Steps:
```
docker compose up --build
```

Services:
- Web (static): http://localhost:8080
- API: http://localhost:8000 (Swagger at /docs)
- Postgres: localhost:5432 (db=liquetax, user=postgres, pass=postgres)

Apply DB migrations is handled automatically on api startup.

Environment overrides (optional):
- Edit docker-compose.yml env variables under `api` service for JWT secret, Razorpay keys, etc.

## Local (manual)

1) Start Postgres
2) Install API deps:
```
pip install -r server/requirements.txt
```
3) Run migrations:
```
cd server
alembic upgrade head
```
4) Start API:
```
uvicorn app.main:app --reload --port 8000 --app-dir server
```
5) Open frontend:
- Serve the static site (index.html) via any static server or open directly:
  - `python -m http.server 8080` (then http://localhost:8080)

## Staging/Production

- Build API image:
```
docker build -t your-registry/liquetax-api:latest ./server
```
- Push to registry and deploy to your platform (Render/Fly/DO/Kubernetes).
- Configure environment:
  - DATABASE_URL
  - CORS_ALLOW_ORIGINS
  - JWT_SECRET
  - EXPORT_DIR
  - SHEETS_WEBHOOK (optional)
  - RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET / RAZORPAY_WEBHOOK_SECRET
  - SENTRY_DSN (optional)
  - BACKUP_ENABLED=1 (optional, requires pg_dump available in container or sidecar)

- Static hosting:
  - Serve index.html, portal.html, scripts/, styles/, assets/ via CDN or static hosting (CloudFront/S3, Netlify, Vercel, Nginx).

## Post-deploy Checklist

- API /docs reachable and shows v1 endpoints.
- Alembic migrations apply on first boot.
- Lead modal sends POST to /api/v1/leads (check DB).
- Razorpay sandbox:
  - Create invoice → init pay → configure webhook → receive paid event.
- Nightly jobs:
  - Leads CSV files in EXPORT_DIR
  - Sheets webhook receives payload (if configured)
  - Backups enabled and running (optional)
- Sentry receiving errors (if DSN set)
- CORS allows your frontend origin(s)