$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$psql = Get-ChildItem 'C:\Program Files\PostgreSQL' -Recurse -Filter psql.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $psql) { throw 'PostgreSQL client was not found. Install PostgreSQL 15+ and rerun this script.' }
$service = Get-Service -Name 'postgresql-*' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($service -and $service.Status -ne 'Running') { Start-Service $service.Name }
Write-Host 'If psql asks for a password, provide the PostgreSQL administrator password.'
$admin = if ($env:POSTGRES_ADMIN_USER) { $env:POSTGRES_ADMIN_USER } else { 'postgres' }
& $psql -h localhost -U $admin -d postgres -f (Join-Path $root 'scripts\postgresql\setup-development.sql')
if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL setup failed. Set POSTGRES_ADMIN_USER and provide the administrator password, then rerun.' }
& npm.cmd --prefix (Join-Path $root 'dhisoft-travel-os-backend') run db:setup
