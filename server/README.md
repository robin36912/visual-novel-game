# Liquetax FastAPI Server (Scaffold)

FastAPI scaffold with PostgreSQL via SQLAlchemy and Alembic, correlation IDs, CORS, JWT auth, Razorpay sandbox, and a nightly export scheduler. Implements `/api/v1/leads` (DB-backed), `/api/v1/auth/*`, `/api/v1/invoices` (+payments), and health checks.

## Quick start (local)

1) Install dependencies
```
pip install -r server/requirements.txt
```

2) Set environment
- Copy `.env.example` and set variables as needed:
```
export DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/liquetax"
export CORS_ALLOW_ORIGINS="http://localhost:3000,http://localhost:8000"
export JWT_SECRET="please-change-me"
export EXPORT_DIR="server/exports"
# Optional webhook (Apps Script/any endpoint) to receive JSON export
export SHEETS_WEBHOOK=""

# Razorpay sandbox (from dashboard)
export RAZORPAY_KEY_ID=""
export RAZORPAY_KEY_SECRET=""
export RAZORPAY_WEBHOOK_SECRET=""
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

- POST `/api/v1/auth/register` — returns access/refresh JWT
- POST `/api/v1/auth/login` — returns access/refresh JWT
- POST `/api/v1/auth/refresh` — returns new tokens
- POST `/api/v1/auth/logout` — stateless ok

- POST `/api/v1/leads` — create a lead (persisted)
- GET `/api/v1/leads` — list leads

- POST `/api/v1/invoices` — create invoice (amount in paise)
- GET `/api/v1/invoices` — list invoices
- POST `/api/v1/invoices/{id}/pay` — create Razorpay order and return `order_id` and `key_id`
- POST `/api/v1/invoices/webhook` — Razorpay webhook (set this URL in dashboard)

- GET `/health` — service health
- GET `/api/v1/health` — API health

## Nightly exports

- Scheduler runs daily at 02:00 UTC (configurable in code) and:
  - Exports leads to CSV at `$EXPORT_DIR/leads_YYYYMMDD.csv`
  - Posts the full leads payload to `$SHEETS_WEBHOOK` if set (with retry/backoff)

## Docker

```
docker build -t liquetax-api ./server
docker run \
  -e DATABASE_URL="postgresql+psycopg://postgres:postgres@host.docker.internal:5432/liquetax" \
  -e JWT_SECRET="change-me" \
  -e RAZORPAY_KEY_ID="rzp_test_xxx" \
  -e RAZORPAY_KEY_SECRET="yyy" \
  -p 8000:8000 liquetax-api
```

## Notes

- CORS is permissive for development. Tighten in production via environment.
- Correlation IDs (`x-correlation-id`) are added to responses for observability.
- Alembic migrations are located in `server/alembic`. Initial migration creates `tenants`, `users`, and `leads`; second migration adds `invoices` and `payment_logs`.
- For Google Sheets, use an Apps Script Web App as webhook or a server endpoint that writes to Sheets.