# Jobs Module

## Purpose
Manage field jobs assigned to workers.

## Tables
- jobs
- job_status_history

## Job Statuses
- UNASSIGNED
- ASSIGNED
- ON_THE_WAY
- ARRIVED
- IN_PROGRESS
- COMPLETED
- CANCELLED

## Admin APIs
- GET /api/v1/admin/jobs
- POST /api/v1/admin/jobs
- GET /api/v1/admin/jobs/:id
- POST /api/v1/admin/jobs/:id/assign

## Worker APIs
- GET /api/v1/worker/jobs
- GET /api/v1/worker/jobs/:id
- POST /api/v1/worker/jobs/:id/status

## Rules
- One active job per request.
- Worker can access only own jobs.
- Job status transitions are controlled.
- Completed job updates linked request status if request is WORK_IN_PROGRESS.