# 1nest Platform Master Document

## Project Name
1nest.in Local Service & Project Management Platform

## Business Model
1nest operates as a primary service provider.

Customers request services.
1nest manages workers/vendors.
Customer pays 1nest.
1nest settles workers/vendors internally.

## Service Tiers

### Tier 1
Fixed standardized services.
Payment options:
- Pay at booking
- Pay after service

### Tier 2
Inspection/repair services.
Flow:
- Inspection fee
- Site visit
- Diagnosis
- Estimate
- Customer approval
- Work
- Final payment

### Tier 3
Custom/project services.
Flow:
- Requirement form
- Consultation
- Quotation
- Advance
- Milestone payments
- Completion

## Platforms

### Customer Website
Next.js 16 App Router website for SEO and service requests.

### Customer Android App
React Native Expo app for Play Store.

### Admin/Ops Panel
Next.js admin dashboard for business operations.

### API
Central Next.js API app for web and mobile.

### Worker/Partner App
React Native Expo app for field workers and vendors.

### Vendor Portal
Planned in later phase.

## Architecture
Modular monolith.
API-first.
Config-driven.
Feature-flag controlled rollout.
Provider/adapter pattern for external services.

## Tech Stack
- Next.js 16
- TypeScript
- Tailwind CSS
- React Native
- Expo
- PostgreSQL
- Prisma
- Zod
- TanStack Query
- Zustand
- Razorpay/Cashfree
- Fast2SMS
- Resend/AWS SES
- Google Maps/Mappls
- Firebase Cloud Messaging

## Core Modules
- auth
- catalog
- requests
- scheduling
- estimation
- orders
- payments
- finance
- workers
- vendors
- geo
- feedback
- notifications
- chat
- crm
- telephony
- reports
- settings

## Important Rules
1. Do not hardcode business rules.
2. External providers must use interfaces.
3. Every module must be documented.
4. Every phase must update CURRENT_CONTEXT.md.
5. Every new chat should read CURRENT_CONTEXT.md first.
6. Feature additions should be module-based.
7. Avoid full-system rewrites.