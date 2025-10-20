# API_CONTRACT.md

Style: REST, JSON, versioned at `/api/v1`. Auth via Bearer token (JWT). All responses include `correlation_id` in headers. Errors follow `{error_code, message, details?}`.

## Auth

POST `/api/v1/auth/register`
- Request: `{name, email, phone?}`
- Response: `{user_id, next_step:"verify_otp"}`
- Errors: `400` invalid input, `409` already exists

POST `/api/v1/auth/login`
- Request: `{email_or_phone, otp_or_password}`
- Response: `{access_token, refresh_token, user:{id,name,role}}`
- Errors: `400`, `401`, `429`

POST `/api/v1/auth/refresh`
- Response: `{access_token, refresh_token}`

POST `/api/v1/auth/logout`
- Response: `{ok:true}`

## Leads

POST `/api/v1/leads`
- Request: `{name,email,phone,state,service,source,consent}`
- Response: `{lead_id, created_at}`

GET `/api/v1/leads?from=…&to=…&state=…&service=…` (admin)
- Response: `{items:[…], cursor?}`

## Documents

POST `/api/v1/documents/presign`
- Request: `{filename,size,mime,tags?}`
- Response: `{upload_url, file_key, required_headers}`

POST `/api/v1/documents/complete`
- Request: `{file_key, checksum, meta?}`
- Response: `{document_id}`

GET `/api/v1/documents?owner_id=…&tag=…`
- Response: `{items:[{id,filename,size,type,created_at,tags}…]}`

GET `/api/v1/documents/{id}/download`
- Response: `{signed_url, expires_at}`

GET `/api/v1/documents/{id}/audit`
- Response: `{events:[{ts,actor,event,ip}]}`

## Invoices & Payments

POST `/api/v1/invoices`
- Request: `{client_id, items:[{desc,qty,rate,tax%}], currency, notes?}`
- Response: `{invoice_id, total, tax_breakup}`

GET `/api/v1/invoices?client_id=…&status=…`
- Response: `{items:[{id,total,status,created_at,paid_at?}]}`

POST `/api/v1/invoices/{id}/pay`
- Response: `{razorpay_order_id, amount, currency}`

POST `/api/v1/payments/webhook` (no auth)
- Request: Razorpay payload + signature header
- Response: `{ok:true}` (idempotent)

## Compliance & Reminders

GET `/api/v1/compliance/calendar?client_id=…`
- Response: `{items:[{form,due_date,status}]}`

POST `/api/v1/compliance/reminders`
- Request: `{client_id, form, due_date, schedule:["T-7","T-3","T-1"]}`
- Response: `{job_ids:[…]}`

## Support

POST `/api/v1/support/tickets`
- Request: `{client_id, subject, category, priority, body}`
- Response: `{ticket_id, status}`

GET `/api/v1/support/tickets?client_id=…`
- Response: `{items:[{id,status,updated_at}]}`

## Referrals

POST `/api/v1/referrals/activate`
- Response: `{code, link}`

GET `/api/v1/referrals/summary?client_id=…`
- Response: `{credits, redemptions}`

## Admin / Theming

POST `/api/v1/admin/theme`
- Request: `{tenant_id, logo_url, primary_color, accent_color, domain, feature_flags:{}}`
- Response: `{tenant_id, updated:true}`

GET `/api/v1/admin/tenants`
- Response: `{items:[{tenant_id, domain, features}]}`

## Error Model

- All non-2xx: `{error_code, message, details?, correlation_id}`