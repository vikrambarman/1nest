# Development Rules

1. Always work phase-wise.
2. Do not mix multiple phases unnecessarily.
3. Every new feature must be a module or extension of a module.
4. External integrations must use provider interfaces.
5. Do not hardcode service catalog data.
6. Do not hardcode notification templates.
7. Do not hardcode GST rates.
8. Use feature flags for unfinished modules.
9. Every phase completion requires documentation update.
10. API routes must be versioned under /api/v1.
11. Business logic should not live inside UI components.
12. Mobile and web must consume the same API contract.
13. Keep customer experience simple.
14. Keep admin operations practical.
15. Test before marking phase complete.