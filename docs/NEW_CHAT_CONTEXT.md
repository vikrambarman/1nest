# New Chat Context

Copy this into any new chat when continuing this project.

PROJECT NAME:
1nest.in Local Service & Project Management Platform

BUSINESS MODEL:
1nest operates as primary service provider.
Customers request services.
1nest manages workers/vendors.
Customer pays 1nest.
1nest settles workers/vendors internally.

SERVICE TIERS:
Tier 1 = Fixed standardized services. Payment options: pay at booking + pay after service.
Tier 2 = Inspection/repair services. Flow: inspection fee + diagnosis + estimate approval + work.
Tier 3 = Custom/project services. Flow: consultation + quotation + advance + milestone payments.

PLATFORMS:
1. Customer Website: Next.js 16 App Router.
2. Customer Android App: React Native + Expo, Play Store downloadable.
3. Admin/Ops Web Panel: Next.js dashboard.
4. Worker/Partner Android App: React Native + Expo.
5. Central API: Next.js API app.
6. Vendor Portal: planned later.

ARCHITECTURE:
Modular monolith.
API-first.
Config-driven.
Vertical slice modules.
Provider/adapter pattern.
Feature flags.
Documentation after every phase.

TECH STACK:
Next.js 16, TypeScript, Tailwind CSS, React Native, Expo, PostgreSQL, Prisma, Zod, TanStack Query, Zustand.
Payments: Razorpay/Cashfree.
SMS/WhatsApp: Fast2SMS after DLT/template approval.
Email: Resend initially, AWS SES later.
Maps: Google Maps or Mappls via adapter.
Push: Firebase Cloud Messaging.

CORE MODULES:
auth, catalog, requests, scheduling, estimation, orders, payments, finance, workers, vendors, geo, feedback, notifications, chat, crm, telephony, reports, settings.

CURRENT STATUS:
Phase 0 foundation setup.
Next phase: Phase 1 Lead Engine + Service Catalog.

IMPORTANT RULES:
- Read docs/CURRENT_CONTEXT.md first.
- Do not rewrite whole system for new features.
- Add features as modules.
- Update docs after each phase.
- Use provider interfaces for external services.