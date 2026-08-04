#!/usr/bin/env bash
set -euo pipefail
cp dhisoft-travel-os-backend/.env.example dhisoft-travel-os-backend/.env
cp dhisoft-travel-os-frontend/.env.example dhisoft-travel-os-frontend/.env.local
npm install
npm run install:all
npm run db:setup
