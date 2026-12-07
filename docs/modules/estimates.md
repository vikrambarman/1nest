# Estimates Module

## Purpose
Create and manage estimates for service requests.

## Tables
- estimates
- estimate_items

## Estimate Statuses
- DRAFT
- SENT
- APPROVED
- REJECTED
- EXPIRED
- CANCELLED

## Item Types
- MATERIAL
- LABOR
- SERVICE
- ADJUSTMENT

## Admin APIs
- GET /api/v1/admin/estimates
- POST /api/v1/admin/estimates
- GET /api/v1/admin/estimates/:id
- POST /api/v1/admin/estimates/:id/send
- POST /api/v1/admin/estimates/:id/cancel

## Customer APIs
- GET /api/v1/customer/estimates
- GET /api/v1/customer/estimates/:id
- POST /api/v1/customer/estimates/:id/approve
- POST /api/v1/customer/estimates/:id/reject

## Rules
- One active DRAFT/SENT estimate per request.
- Only DRAFT estimate can be sent.
- Only SENT estimate can be approved or rejected.
- Approval updates request status to ESTIMATE_APPROVED.
- Rejection updates request status to ESTIMATE_REJECTED.
- Money is calculated in paise.