#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
psql -h localhost -U "${POSTGRES_ADMIN_USER:-postgres}" -d postgres -f "$ROOT/scripts/postgresql/setup-development.sql"
npm --prefix "$ROOT/dhisoft-travel-os-backend" run db:setup
