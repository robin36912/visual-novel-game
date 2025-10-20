# ARCHITECTURE.md

## Purpose

Liquetax Client Portal (2025) — a multi-tenant, secure, automation-first platform for CA/CS/Legal workflows: lead capture, documents, deadlines, payments, support, referrals. White-labelable for other firms with minimal changes.

## System Overview

* Frontend: Next.js 14 (SSR/ISR), Tailwind, Framer Motion
* Backend: FastAPI (Python 3.11+), Pydantic, Uvicorn/Gunicorn
* DB: PostgreSQL (primary), Redis (cache/queues)
* Storage: S3/Firebase (presigned URLs)
* Messaging: WhatsApp API (360dialog/Twilio), SES/Sendgrid email
* Payments: Razorpay
* Analytics: GA4 + Metabase/Amplitude
* Observability: Sentry, structured logs, correlation IDs
* Hosting/CI: Docker, GitHub Actions, Render/AWS/DO (blue/green)

## Modules

1. Auth & RBAC (Client/CA/Admin), 2FA, short-lived JWT + refresh
2. Leads & CRM sync (daily export)
3. Document Vault (upload, versioning, audit trail)
4. Invoices & Payments (webhooks, receipts)
5. Compliance Calendar & Reminders (T-7/T-3/T-1 via WA/Email)
6. Support & Ticketing (hybrid human/bot)
7. Referrals & Credits
8. Theming/White-Label (tenant_id, feature flags, domains)

## Multi-Tenancy

* Isolation: tenant_id on all rows; row-level filtering in service layer
* Config: theme (logo/colors/domain), module flags per tenant
* Admin: Liquetax super-admin to manage tenants, plans, usage

## Key Flows (high level)

* Lead→PDF: Lead modal blocks, POST /leads, open PDF, auto WA/email ack
* Upload: FE presign → direct PUT to storage → /documents/complete
* Payment: Create order → Razorpay checkout → webhook marks paid → receipt
* Reminder: Schedule jobs → WA/Email → mark filed stops chain

## Security & Compliance

* TLS 1.3; AES-256 at rest; OWASP Top-10 guardrails; strict CORS/CSP
* RBAC, least-privilege IAM, secrets in vault, audit logs (immutable)
* DPDP Act 2023: consent capture, retention, export/delete data requests

## Availability & Scale

* Targets: p95 API &lt; 250ms; 99.9% uptime
* Horizontal scale (stateless app + sticky sessions if needed)
* Daily DB backups + monthly restore drills

## SLOs & Monitoring

* SLOs: Uptime 99.9%, Payment success ≥ 98%, Reminder delivery ≥ 99%
* Alerts: error rate, latency p95, webhook failures, queue backlogs

## Mermaid Diagrams

### Architecture (component view)

```mermaid
flowchart LR
  A[Client Browser\nNext.js 14] <--> B[FastAPI API Gateway]
  B --> C[Auth Service]
  B --> D[Leads Service]
  B --> E[Documents Service]
  B --> F[Invoices/Payments Service]
  B --> G[Compliance/Reminders Service]
  B --> H[Support/Tickets Service]
  B --> I[Referrals/Theming Service]
  B --> J[(PostgreSQL)]
  B <-->|cache/queues| K[(Redis)]
  E <-->|presigned URLs| L[(S3/Firebase Storage)]
  F --> M[[Razorpay]]
  G --> N[[WhatsApp API / Email]]
  B --> O[[GA4/Metabase]]
  B --> P[[Sentry/Logs]]
```

### Sequence — Lead → PDF

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend (Next.js)
  participant API as FastAPI (/leads)
  participant WA as WhatsApp/Email
  U->>FE: Click "Download PDF"
  FE->>U: Show Lead Modal (blocking)
  U->>FE: Submit lead form
  FE->>API: POST /leads {payload}
  API-->>FE: 201 {lead_id}
  FE->>U: Open PDF immediately
  API->>WA: Send acknowledgement (opt-in)
  API->>API: Queue nightly CRM export
```

### Sequence — Upload

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant API as FastAPI (/documents)
  participant S3 as Storage
  U->>FE: Choose file
  FE->>API: POST /documents/presign {meta}
  API-->>FE: {upload_url,file_key}
  FE->>S3: PUT file (presigned)
  FE->>API: POST /documents/complete {file_key}
  API-->>FE: {document_id}
  API->>API: Append audit event
```

### Sequence — Payment

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant API as FastAPI (/invoices)
  participant RZP as Razorpay
  FE->>API: POST /invoices/{id}/pay
  API-->>FE: {razorpay_order_id,amount}
  FE->>RZP: Open Checkout
  RZP-->>API: Webhook (signature)
  API->>API: Verify + mark paid, create receipt
  API-->>FE: Update status via polling/socket
  API->>U: Send receipt (WA/Email)
```

### Sequence — Reminder

```mermaid
sequenceDiagram
  participant CA as CA/Portal
  participant API as FastAPI (/compliance)
  participant Q as Queue/Worker (Redis)
  participant WA as WhatsApp/Email
  CA->>API: POST /compliance/reminders {T-7,T-3,T-1}
  API->>Q: Schedule jobs
  Q->>WA: Send reminder at schedule
  U->>API: Mark as filed
  API->>Q: Cancel future reminders
```