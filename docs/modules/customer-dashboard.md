# Customer Dashboard Module

## Purpose
Allow logged-in customers to view their service requests.

## Web Screens
- /login
- /dashboard
- /dashboard/requests/[id]

## Mobile Screens
- /login
- /dashboard

## APIs Used
- GET /api/v1/auth/me
- GET /api/v1/customer/requests
- GET /api/v1/customer/requests/:id

## Rules
- Customer can only view own requests.
- Old requests are linked by phone on first login.
- New requests created while logged in are attached to userId.