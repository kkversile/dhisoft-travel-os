# Local installation

Prerequisites: Node.js 22+, npm 10+, and PostgreSQL 15+. Docker is not required.

## Windows

```powershell
.\scripts\windows\install.ps1
.\scripts\windows\setup-postgresql.ps1
.\scripts\windows\start.ps1
```

The setup script creates the local development role/database from `scripts/postgresql/setup-development.sql`, applies versioned Prisma migrations, and seeds the database.

## Credentials

All local seed accounts use `Admin@12345`:

Use the tenant slug `demo-travels` when signing in as a demo tenant user, or `second-travels` for the second seeded tenant.

- `platform.admin@dhisoft.local`
- `owner@demo-travels.local`
- `sales@demo-travels.local`
- `operations@demo-travels.local`
- `finance@demo-travels.local`
- `owner@second-travels.local`

## Commands

```bash
npm run install:all
npm run db:migrate
npm run db:seed
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npm run verify
```

URLs: frontend `http://localhost:5100`, backend `http://localhost:5008`, Swagger `http://localhost:5008/api/docs`, health `http://localhost:5008/health`.
