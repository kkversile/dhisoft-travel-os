# Architecture

Next.js frontend and NestJS backend are separate applications. PostgreSQL is authoritative. Every business record is tenant-scoped. Money uses Prisma Decimal. Itinerary services use canonical keys to make reconciliation idempotent. Quotation acceptance and payment recording use serializable transactions and unique idempotency keys.
