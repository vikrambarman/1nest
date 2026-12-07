# Customer Mobile Payments Module

## Purpose
Allow customers to pay from mobile app.

## Screens
- Payables
- Payments
- Receipt

## Payment Sources
- REQUEST_INSPECTION
- REQUEST_BOOKING
- ESTIMATE

## Gateway
Razorpay Native SDK

## APIs Used
- GET /api/v1/customer/requests
- GET /api/v1/customer/estimates
- GET /api/v1/customer/payments
- POST /api/v1/customer/payments/create
- POST /api/v1/payments/razorpay/verify

## Rules
- Amount validated server-side.
- Paid payables hidden automatically.
- Signature verification mandatory.
- Native SDK requires Android development build.