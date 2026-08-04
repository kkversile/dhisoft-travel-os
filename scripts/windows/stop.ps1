$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('node.exe','npm.cmd','npm.exe') -and $_.CommandLine -like "*$root*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Write-Host 'Stopped DHISOFT Travel OS processes.'
