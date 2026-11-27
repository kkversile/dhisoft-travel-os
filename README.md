# DHISOFT Travel OS

A secure travel-operations SaaS foundation built with **Next.js, NestJS, Prisma and PostgreSQL** for the core agency/DMC workflow:

**Customer → Enquiry → Itinerary → Costing → Quotation → Booking → Payment Verification → Operations**

The project focuses on the workflow and security backbone needed to turn a travel enquiry into an operationally manageable booking.

Explore [DHISOFT’s travel software development services](https://dhisoft.in/industries/travel-hospitality) for more on building systems for travel agencies and tour operators.

## Product scope

Core implemented areas include:

- Customer management
- Travel enquiries
- Itinerary workflow
- Decimal-safe costing
- Quotations
- Booking workflow
- Payment verification
- Operations-task handoff
- Tenant, branch and permission-aware access
- API-backed application screens

## Architecture and security

The secure vertical slice includes:

- HTTP-only cookie authentication
- Rotating refresh sessions
- CSRF protection
- Tenant guards
- Branch guards
- Permission guards
- Real API-backed frontend workflows
- Prisma schema and migration-backed persistence

These controls are designed to establish a safe foundation before adding wider commercial integrations and portals.

## Technology

### Frontend

- Next.js
- React
- TypeScript

### Backend

- NestJS
- TypeScript
- Prisma
- PostgreSQL
- REST APIs

## Workflow model

```text
Customer
   ↓
Enquiry
   ↓
Itinerary
   ↓
Costing
   ↓
Quotation
   ↓
Booking
   ↓
Payment Verification
   ↓
Operations Tasks
```

The workflow is deliberately modelled as connected business states rather than isolated CRUD screens.

## Current implementation boundary

The repository contains the secure core travel workflow. The following are intentionally deferred or deployment/integration-specific:

- Advanced supplier integrations
- Customer/vendor/agent portals beyond the current core slice
- Full accounting
- Production PDF/document generation
- External payment gateways
- Additional supplier/channel integrations

Keeping those boundaries explicit avoids presenting mock or incomplete integrations as production-certified capabilities.

## Run locally

### Windows

Use:

```text
scripts/windows/setup-postgresql.ps1
scripts/windows/start.ps1
```

### Unix-like systems

Use the corresponding scripts under:

```text
scripts/unix/
```

## What this repository demonstrates

This project demonstrates **travel-domain workflow modelling, secure multi-tenant architecture, authorization design, quotation-to-booking state transitions, database-backed product workflows and end-to-end Next.js/NestJS product engineering**.
