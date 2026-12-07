# Payments Module

## Purpose
Handle customer payments, manual payments, receipts and refunds.

## Tables
- payments
- invoices
- refunds

## Payment Sources
- REQUEST_INSPECTION
- REQUEST_BOOKING
- ESTIMATE

## Payment Methods
- GATEWAY
- CASH
- UPI
- MANUAL

## Payment Statuses
- PENDING
- INITIATED
- SUCCESS
- FAILED
- REFUNDED
- CANCELLED

## Customer APIs
- POST /api/v1/customer/payments/create
- GET /api/v1/customer/payments
- GET /api/v1/customer/payments/:paymentNumber
- POST /api/v1/payments/razorpay/verify

## Admin APIs
- GET /api/v1/admin/payments
- POST /api/v1/admin/payments/manual
- POST /api/v1/admin/payments/:id/refund

## Webhook
- POST /api/v1/webhooks/payments/razorpay

## Rules
- Amount is always validated server-side.
- Successful duplicate payment is blocked for same source.
- Invoice is generated once per successful payment.
- Webhook signature verification is mandatory.
- Gateway signature verification is mandatory.