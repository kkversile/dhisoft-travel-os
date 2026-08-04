$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 22+ is required.' }
& npm.cmd --prefix (Join-Path $root 'dhisoft-travel-os-backend') install --no-audit --no-fund
& npm.cmd --prefix (Join-Path $root 'dhisoft-travel-os-frontend') install --no-audit --no-fund
if (-not (Test-Path (Join-Path $root 'dhisoft-travel-os-backend\.env'))) { Copy-Item (Join-Path $root 'dhisoft-travel-os-backend\.env.example') (Join-Path $root 'dhisoft-travel-os-backend\.env') }
if (-not (Test-Path (Join-Path $root 'dhisoft-travel-os-frontend\.env.local'))) { Copy-Item (Join-Path $root 'dhisoft-travel-os-frontend\.env.example') (Join-Path $root 'dhisoft-travel-os-frontend\.env.local') }
Write-Host 'Dependencies installed. Run .\scripts\windows\setup-postgresql.ps1, then .\scripts\windows\start.ps1.'
