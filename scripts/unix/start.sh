#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$ROOT/logs"
npm --prefix "$ROOT/dhisoft-travel-os-backend" run db:migrate
(npm --prefix "$ROOT/dhisoft-travel-os-backend" run start:dev >"$ROOT/logs/backend.log" 2>&1 & echo $! >"$ROOT/logs/backend.pid")
for _ in $(seq 1 30); do curl -fsS http://localhost:5008/health >/dev/null && break; sleep 1; done
(npm --prefix "$ROOT/dhisoft-travel-os-frontend" run dev >"$ROOT/logs/frontend.log" 2>&1 & echo $! >"$ROOT/logs/frontend.pid")
echo 'Frontend: http://localhost:5100'
echo 'Backend:  http://localhost:5008'
echo 'Swagger: http://localhost:5008/api/docs'
echo 'Health:   http://localhost:5008/health'
