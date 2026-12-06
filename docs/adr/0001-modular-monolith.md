# ADR 0001 — Use Modular Monolith

## Status
Accepted

## Context
1nest needs to start fast and add features gradually without full rewrite.

## Decision
Use modular monolith architecture instead of microservices.

## Consequences
- Faster development
- Easier debugging
- Lower infra cost
- Modules can be separated later if needed