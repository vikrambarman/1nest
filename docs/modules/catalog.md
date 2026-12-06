# Catalog Module

## Purpose
Manage service categories, services and dynamic service fields.

## Tables
- service_categories
- services
- service_fields

## Public APIs
- GET /api/v1/categories
- GET /api/v1/services
- GET /api/v1/services/:slug

## Rules
- Inactive categories are hidden.
- Inactive services are hidden.
- Fields are service-specific.
- Field keys are unique per service.
- Dynamic field config stored in JSON.