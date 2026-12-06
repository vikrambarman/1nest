# Architecture

## Type
Modular Monolith

## Apps

### apps/web
Customer-facing website.

### apps/admin
Admin, operations, finance panels.

### apps/api
Central API consumed by web, admin, and mobile apps.

### apps/customer-app
React Native customer Android app.

### apps/partner-app
React Native worker/vendor Android app.

## Packages

### packages/db
Prisma schema and database client.

### packages/shared
Shared TypeScript types and DTOs.

## Future Packages
- packages/core
- packages/notifications
- packages/payments
- packages/geo
- packages/telephony
- packages/ui

## Design Principles
- API-first
- Vertical slice modules
- Provider adapters
- Feature flags
- Event-driven side effects
- Documentation after each phase