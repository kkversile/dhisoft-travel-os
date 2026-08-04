#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
npm --prefix "$ROOT/dhisoft-travel-os-backend" run typecheck
npm --prefix "$ROOT/dhisoft-travel-os-frontend" run typecheck
for url in http://localhost:5008/health http://localhost:5008/api/docs http://localhost:5100 http://localhost:5100/login; do curl -fsSI "$url" >/dev/null; echo "verified $url"; done
