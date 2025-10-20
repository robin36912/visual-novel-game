# Liquetax Client Portal — Demo + Backend Scaffold

A modern, client-first demo that combines:
- A minimal Visual Novel engine (interactive demo)
- Liquetax tools: Pricing Wizard, GST comparator, Referral, Chatbot
- Client Portal (demo) with deadlines, invoices, uploads
- FastAPI backend scaffold (JWT, Leads, Invoices + Razorpay sandbox)
- Nightly exports, optional Google Sheets webhook, optional backups
- CI workflow and Docker Compose for local orchestration

---

## Frontend Features

- Top nav with avatar menu and language stub (English | हिंदी)
- Hero banner with animated blue–green wave
- Pricing Wizard with WhatsApp share and PDF download (gated by lead capture)
- GST Scheme Comparator (copy/share)
- Referral link generator + WhatsApp share and detection
- Chatbot widget (FAQ + WhatsApp escalation)
- Client Portal demo (OTP 123456): deadlines, invoices, uploads, ICS export

VN engine demo (for interactive showcase):
- Title screen with Continue / Start New Game
- Typewriter dialogue, skip-to-full, keyboard advance
- Wipe-left transitions, portrait polish
- Choices with state flags
- Dev console (jump/inspect/skip)

---

## Backend (FastAPI) Features

- JWT Auth: register, login, refresh, logout
- Leads API persisted to PostgreSQL
- Invoices + Razorpay sandbox:
  - Create invoice, init payment (order_id), webhook verification
  - Marks invoice paid, assigns receipt number, logs events
- Nightly exports:
  - CSV to server/exports
  - Optional Google Sheets webhook (retry/backoff)
- Optional nightly DB backups (pg_dump) when BACKUP_ENABLED=1
- Sentry integration (optional), correlation IDs, CORS

---

## Repository Structure

```
.
├── assets/                # images/music etc. for the demo
├── scripts/               # frontend JS (calculators, chatbot, portal, leads gate)
├── styles/                # global CSS theme + utilities
├── server/                # FastAPI backend
│   ├── app/
│   │   ├── api/v1/        # routes: auth, leads, invoices
│   │   ├── core/          # settings
│   │   ├── models.py      # SQLAlchemy models (tenants, users, leads, invoices, payment_logs)
│   │   ├── db.py, deps.py # DB setup + dependency
│   │   ├── security.py    # JWT + password hashing
│   │   ├── exporters.py   # CSV + Sheets webhook export
│   │   ├── scheduler.py   # nightly jobs (exports/backups)
│   │   └── backups.py     # pg_dump wrapper
│   ├── alembic/           # migrations (initial + invoices)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── README.md          # API quickstart
├── index.html             # main page
├── portal.html            # client portal demo
├── docker-compose.yml     # local stack (db, api, web)
├── .github/workflows/api-ci.yml  # CI pipeline for API
├── ARCHITECTURE.md        # system overview + diagrams
├── API_CONTRACT.md        # REST contract outline
├── DESIGN_TOKENS.md       # UI tokens + component checklist
├── DEPLOYMENT.md          # deployment guide
└── README.md
```

---

## Quick Start

Option A — Docker Compose (recommended):
```
docker compose up --build
```
- Web (static): http://localhost:8080
- API: http://localhost:8000 (Swagger at /docs)
- Postgres: localhost:5432 (liquetax / postgres / postgres)

Option B — Manual:
1) Start Postgres
2) Install API deps:
```
pip install -r server/requirements.txt
```
3) Run migrations:
```
cd server && alembic upgrade head && cd ..
```
4) Start API:
```
uvicorn app.main:app --reload --port 8000 --app-dir server
```
5) Serve frontend:
```
python -m http.server 8080
```
Open http://localhost:8080

---

## Configure

Environment variables (see `server/.env.example`):
- DATABASE_URL
- CORS_ALLOW_ORIGINS
- JWT_SECRET, ACCESS_TOKEN_MINUTES, REFRESH_TOKEN_DAYS
- EXPORT_DIR
- SHEETS_WEBHOOK (optional)
- RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
- SENTRY_DSN (optional)
- BACKUP_ENABLED=1 (optional; requires pg_dump)

Frontend lead capture posts to:
- window.LEADS_WEBHOOK (default: http://localhost:8000/api/v1/leads)

---

## CI

- GitHub Actions: `.github/workflows/api-ci.yml`
  - Spins up Postgres, installs deps, applies Alembic, runs API smoke checks

---

## Notes

- Portal login uses demo OTP 123456 and localStorage persistence.
- Razorpay integration is sandbox-ready; configure keys to test full payment loop.
- Nightly jobs run at 02:00 UTC (exports) and 03:00 UTC (optional backups).

---

## Original VN Template Notes

If you only want the VN engine, open `index.html` and edit `scripts/script.js` Scenes object. The engine is self-contained and works offline.

For feature brainstorming and planning, see INTRO.md. Architecture/API docs are in ARCHITECTURE.md and API_CONTRACT.md.
