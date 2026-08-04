# DHISOFT Travel OS

DHISOFT Travel OS is a split Next.js/NestJS/PostgreSQL application for the core travel workflow: customer → enquiry → itinerary → decimal-safe costing → quotation → booking → payment verification → operations tasks.

The secure core vertical slice is implemented with HTTP-only cookie authentication, rotating refresh sessions, CSRF protection, tenant/branch/permission guards, real API-backed screens, and an actual Prisma migration. Advanced supplier integrations, portals, accounting, PDFs, and external gateways remain explicitly deferred.

Start locally with `scripts/windows/setup-postgresql.ps1` and `scripts/windows/start.ps1` on Windows, or the corresponding scripts under `scripts/unix`.
