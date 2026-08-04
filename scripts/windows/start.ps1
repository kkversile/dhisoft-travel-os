$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$logDir = Join-Path $root 'logs'; New-Item -ItemType Directory -Force $logDir | Out-Null
$backend = Join-Path $root 'dhisoft-travel-os-backend'; $frontend = Join-Path $root 'dhisoft-travel-os-frontend'
& npm.cmd --prefix $backend run db:migrate
$backendLog = Join-Path $logDir 'backend.log'; $frontendLog = Join-Path $logDir 'frontend.log'
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','start:dev' -WorkingDirectory $backend -RedirectStandardOutput $backendLog -RedirectStandardError (Join-Path $logDir 'backend-error.log') -WindowStyle Hidden
$healthy = $false; 1..30 | ForEach-Object { Start-Sleep -Seconds 1; try { if ((Invoke-WebRequest http://localhost:5008/health -UseBasicParsing).StatusCode -eq 200) { $script:healthy = $true; break } } catch {} }
if (-not $healthy) { throw "Backend did not become healthy. See $backendLog" }
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev' -WorkingDirectory $frontend -RedirectStandardOutput $frontendLog -RedirectStandardError (Join-Path $logDir 'frontend-error.log') -WindowStyle Hidden
Write-Host 'Frontend: http://localhost:5100'; Write-Host 'Backend:  http://localhost:5008'; Write-Host 'Swagger:  http://localhost:5008/api/docs'; Write-Host 'Health:   http://localhost:5008/health'; Write-Host "Logs:     $logDir"
