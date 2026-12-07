# Worker Collections Module

## Purpose
Allow workers to record cash/UPI collections at site.

## Tables
- payments
- invoices
- daily_settlements

## APIs
- POST /api/v1/worker/jobs/:id/payments
- GET /api/v1/worker/payments
- POST /api/v1/worker/settlements/submit
- GET /api/v1/admin/payments/collections
- GET /api/v1/admin/settlements

## Rules
- Worker can collect only for assigned job.
- Only CASH/UPI allowed.
- Collection creates payment and invoice.
- Daily settlement upserts by worker and date.