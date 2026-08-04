$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
& npm.cmd --prefix (Join-Path $root 'dhisoft-travel-os-backend') run typecheck
& npm.cmd --prefix (Join-Path $root 'dhisoft-travel-os-frontend') run typecheck
foreach ($url in @('http://localhost:5008/health','http://localhost:5008/api/docs','http://localhost:5100','http://localhost:5100/login')) { $response = Invoke-WebRequest $url -UseBasicParsing; Write-Host "$($response.StatusCode) $url" }
