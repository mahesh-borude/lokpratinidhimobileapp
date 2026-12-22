# Remote demo: makes the app reachable from any phone on the internet (e.g. a client in another city).
#
#   npm run demo:tunnel
#
# Starts: API server (port 4000) + Cloudflare tunnel for it, Cloudflare tunnel for Expo (port 8081),
# then Expo itself. Prints the link to open in Expo Go. Keep this window open and the laptop awake
# during the demo; press Ctrl+C to stop everything. The links change every time you run this.
#
# Needs cloudflared once:  winget install --id Cloudflare.cloudflared -e --source winget

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$cloudflared = 'C:\Program Files (x86)\cloudflared\cloudflared.exe'
if (-not (Test-Path $cloudflared)) { $cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source }
if (-not $cloudflared) { throw 'cloudflared not found. Install it: winget install --id Cloudflare.cloudflared -e --source winget' }

$logDir = Join-Path $env:TEMP 'lokpratinidhi-demo'
New-Item -ItemType Directory -Force $logDir | Out-Null
$started = @()

function Start-Tunnel([int]$port) {
  $log = Join-Path $logDir "tunnel-$port.log"
  Remove-Item $log -ErrorAction SilentlyContinue
  $p = Start-Process $cloudflared -ArgumentList @('tunnel', '--no-autoupdate', '--url', "http://localhost:$port") `
    -RedirectStandardError $log -WindowStyle Hidden -PassThru
  $script:started += $p
  for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Seconds 1
    $text = Get-Content $log -Raw -ErrorAction SilentlyContinue
    # Check 'Registered' first: each -match overwrites $Matches, so the URL match must come last.
    if ($text -match 'Registered tunnel' -and $text -match '(https://[a-z0-9-]+\.trycloudflare\.com)') { return $Matches[1] }
  }
  throw "Tunnel for port $port did not start. See $log"
}

try {
  # 1. API server (skip if already running)
  if (-not (Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue)) {
    Write-Host 'Starting API server...'
    $script:started += Start-Process npm.cmd -ArgumentList @('run', 'server') -WorkingDirectory $root -WindowStyle Minimized -PassThru
    Start-Sleep -Seconds 5
  }

  # 2. Tunnels
  Write-Host 'Opening tunnels (about 20 seconds)...'
  $api = Start-Tunnel 4000
  $metro = Start-Tunnel 8081

  $expoGo = $metro -replace '^https://', 'exps://'
  Write-Host ''
  Write-Host '=================================================================' -ForegroundColor Green
  Write-Host ' Send this link to the client (open it in Expo Go):' -ForegroundColor Green
  Write-Host "   $expoGo" -ForegroundColor Yellow
  Write-Host ' Expo Go -> "Enter URL manually" -> paste the link.' -ForegroundColor Green
  Write-Host ' Wait 1-2 minutes after this window says "Logs for your project".' -ForegroundColor Green
  Write-Host '=================================================================' -ForegroundColor Green
  Write-Host ''
  Set-Content (Join-Path $logDir 'link.txt') $expoGo

  # 3. Expo, using the public URLs
  $env:EXPO_PUBLIC_API_URL = $api
  $env:EXPO_PACKAGER_PROXY_URL = $metro
  Set-Location $root
  npx expo start --port 8081 --clear
}
finally {
  # Ctrl+C: close the tunnels (and the API server, if this script started it).
  foreach ($p in $started) { if (-not $p.HasExited) { taskkill /PID $p.Id /T /F | Out-Null } }
}
