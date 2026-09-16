# Codex Local Setup and Verification Prompt

Copy the prompt below into another Codex system to clone, install, configure, start, and test this repository.

```text
Clone, install, configure, start, and test this repository completely:

https://github.com/kkversile/dhisoft-travel-os.git

Use the main branch.

You have permission to run local commands. Work autonomously and do not stop at the first error. Diagnose and fix local setup problems where safe.

Requirements:

1. Clone into:
   C:\projects\dhisoft-travel-os

2. Verify/install prerequisites:
   - Node.js and npm
   - PostgreSQL 17
   - Git

3. Ensure PostgreSQL is running. Create/configure this local development database:

   Database: dhisoft_travel_os
   User: dhisoft_travel_user
   Password: DhisoftTravelLocal2026!

   Use the repository setup script if available:

   scripts\postgresql\setup-development.sql

   Do not invent or expose a production PostgreSQL password. If the PostgreSQL administrator password is unavailable, use an authorized local setup method or clearly report the exact blocker.

4. Install dependencies:

   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-backend
   npm.cmd ci

   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-frontend
   npm.cmd ci

5. Configure backend environment from `.env.example`.

   Ensure:
   - Backend port is 5008
   - PostgreSQL database URL points to `dhisoft_travel_os`
   - COOKIE_DOMAIN is blank for localhost
   - Frontend URL is http://localhost:5100

6. Generate Prisma client, apply migrations, and seed the database:

   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-backend
   npm.cmd run prisma:generate
   npm.cmd run db:migrate
   npm.cmd run db:seed

7. Run backend validation:

   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run build

8. Run frontend validation:

   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-frontend
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run build

9. Start both applications as background development processes:

   Backend:
   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-backend
   npm.cmd run start:dev

   Frontend:
   cd C:\projects\dhisoft-travel-os\dhisoft-travel-os-frontend
   npm.cmd run dev

10. Wait until both ports are listening:

   Frontend: 5100
   Backend: 5008

11. Test these endpoints:

   GET http://localhost:5008/health
   GET http://localhost:5008/api/docs
   GET http://localhost:5100

12. Test login using the seeded account:

   Tenant slug: demo-travels
   Email: owner@demo-travels.local
   Password: Admin@12345

   POST:
   http://localhost:5008/api/auth/login

   JSON body:
   {
     "tenantSlug": "demo-travels",
     "email": "owner@demo-travels.local",
     "password": "Admin@12345"
   }

13. Test tenant-scoped password recovery:

   POST:
   http://localhost:5008/api/auth/forgot-password

   JSON body:
   {
     "tenantSlug": "demo-travels",
     "email": "owner@demo-travels.local"
   }

   Do not print reset tokens or passwords in the final report.

14. Final response must report:

   - Clone location
   - Current Git commit
   - PostgreSQL status
   - Migration and seed status
   - Backend status and URL
   - Frontend status and URL
   - Swagger URL
   - HTTP status for each smoke test
   - Backend test result
   - Frontend test result
   - Any unresolved issue
   - Commands to stop the running servers

Do not push changes or create commits unless explicitly required.
```

The database and account values in this prompt are for local development only. Do not reuse them in production.
