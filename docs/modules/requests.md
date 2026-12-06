# Requests Module

## Purpose
Capture customer service requests and manage their lifecycle.

## Tables
- service_requests
- request_status_history

## Public APIs
- POST /api/v1/requests

## Admin APIs
- GET /api/v1/admin/requests
- GET /api/v1/admin/requests/:id
- PATCH /api/v1/admin/requests/:id/status

## Status Flow
NEW → CONTACTED → VISIT_SCHEDULED → VISIT_COMPLETED → ESTIMATE_SENT → ESTIMATE_APPROVED → WORK_IN_PROGRESS → COMPLETED → CLOSED

Cancellation allowed before work completion.
Estimate rejection can return to CONTACTED.

## Rules
- Reference is unique.
- Phone normalized to 10-digit Indian format.
- Dynamic form data validated against service fields.
- Admin API requires x-admin-key.