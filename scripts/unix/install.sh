#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
npm --prefix "$ROOT/dhisoft-travel-os-backend" install --no-audit --no-fund
npm --prefix "$ROOT/dhisoft-travel-os-frontend" install --no-audit --no-fund
cp -n "$ROOT/dhisoft-travel-os-backend/.env.example" "$ROOT/dhisoft-travel-os-backend/.env" || true
cp -n "$ROOT/dhisoft-travel-os-frontend/.env.example" "$ROOT/dhisoft-travel-os-frontend/.env.local" || true
