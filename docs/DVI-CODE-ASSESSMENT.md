# DVI Code Assessment

The uploaded frontend is a Vite/React application with extensive route pages and Playwright/Vitest coverage. The uploaded backend is a NestJS/Prisma MySQL source tree with broad itinerary, hotel, vehicle, guide, payment, AxisRooms/STAAH and operational logic. Its schema uses many integer identifiers and `Float @db.Float` monetary columns, while lifecycle concerns are spread across legacy tables.

## Retained concepts
Day-wise itineraries, route/hotspot timing, explicit hotel availability, offline hotel approval, canonical hotel selection, single vehicle-build execution, vehicle restrictions, supplier integrations, voucher gating, payments, roles and daily moments.

## Rejected architecture
MySQL, float money, duplicated draft/confirmed/cancelled records, very large services, implicit tenant selection, synthetic unavailable hotel rows and frontend-triggered rebuilds.

## New mapping
DVI itinerary plan → canonical `Itinerary`; confirmed/cancelled copies → snapshots and state transitions; hotel/vehicle/activity/guide costs → normalized `ItineraryService`; accounts floats → PostgreSQL `Decimal`; role checks → tenant role permissions; build overlap controls → transaction/idempotency architecture.
