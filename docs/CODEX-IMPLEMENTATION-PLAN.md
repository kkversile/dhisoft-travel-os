# Codex implementation plan

This run delivers a locally runnable, secure core Travel OS vertical slice while preserving the existing PostgreSQL/Prisma foundation.

## Priority slices

1. Local configuration, ports, scripts, and a real committed Prisma migration.
2. Cookie-based JWT authentication with rotating refresh sessions, logout, and server-derived tenant context.
3. Tenant-scoped CRM: customers, travellers, and enquiries.
4. Itinerary days/services, decimal-safe costing, quotations, public acceptance, canonical bookings, payments, tasks, and audit.
5. API-backed Next.js pages for the core slice with loading, empty, error, validation, and permission-aware actions.
6. Automated unit/integration checks and runtime verification.

Advanced supplier adapters, portals, accounting, PDF generation, and external gateways remain explicitly tracked until they have real adapters and tests.
