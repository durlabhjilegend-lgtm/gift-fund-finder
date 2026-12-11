param([int]$Port = 8765)
$ErrorActionPreference = 'Stop'
$site = Join-Path $PSScriptRoot 'app'
if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Choose a port between 1024 and 65535.' }
if (-not (Test-Path (Join-Path $site 'index.html'))) { throw 'The app directory is missing.' }
Write-Host "GIFT Fund Finder at http://127.0.0.1:$Port/ (Ctrl+C to stop)"
python -m http.server $Port --bind 127.0.0.1 --directory $site
exit $LASTEXITCODE
