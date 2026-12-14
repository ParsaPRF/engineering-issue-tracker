# dev.ps1 - start the frontend dev server AND the backend with one command.
#
# Why this exists: the documented local loop is two processes in two terminals (runserver on :8000,
# Vite on :5173). That is right, but it means remembering two commands, two directories and two
# environment states -- and the usual failure is starting one of them from the wrong folder. This
# script starts both, exactly as documented (no Docker, no build, hot reload on both sides), waits
# until both answer, prints the URLs, and stops both when either one exits.
#
#   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1    # Windows PowerShell 5.1
#   pwsh -File scripts/dev.ps1                                  # PowerShell 7
#
# Windows only: the port check uses Get-NetTCPConnection and stopping the pair uses taskkill /T.
# On macOS/Linux run the two documented commands (they need nothing else), or port this script's
# Stop-Both to `kill -- -$pid` / a process group.
#
# Options:
#   -NoMigrate   skip the idempotent `manage.py migrate` preflight
#
# Two processes behind one command is the point: this runs the exact development loop from the
# documentation, hot reload included. For the whole stack (PostgreSQL, Redis, worker, Nginx) use
# `docker compose up --build`; for a production-like single origin, that is the containers.
#
# PowerShell 5.1 note: this script deliberately does NOT set $ErrorActionPreference='Stop'. With that
# setting every native command that writes to stderr (runserver and pnpm both do) becomes a
# terminating error. Exit codes are checked explicitly instead.

[CmdletBinding()]
param(
    [switch]$NoMigrate
)

$ErrorActionPreference = "Continue"

$repo = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $repo "backend"
$frontend = Join-Path $repo "frontend"
$python = Join-Path $backend ".venv\Scripts\python.exe"
$backendUrl = "http://127.0.0.1:8000"
# localhost, not 127.0.0.1: Vite binds the host name it was given, which on Windows resolves to ::1
# first, so an IPv4 probe is refused even though the server is up.
$frontendUrl = "http://localhost:5173"

function Say($message) { Write-Host "== $message" -ForegroundColor Cyan }
function Ok($message) { Write-Host "   $message" -ForegroundColor Green }
function Fail($message, $hint) {
    Write-Host ""
    Write-Host "FAILED: $message" -ForegroundColor Red
    if ($hint) { Write-Host "Hint:   $hint" -ForegroundColor Yellow }
    exit 1
}

function Test-PortFree([int]$port) {
    $listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    return -not $listening
}

function Test-Url($url) {
    try {
        $null = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        return $true
    } catch {
        # A 4xx still means "something answered", which is all readiness needs to know.
        return ($null -ne $_.Exception.Response)
    }
}

# ---------------------------------------------------------------------------
# Preflight: fail with a readable message instead of a mid-session crash
# ---------------------------------------------------------------------------
Say "preflight"

if (-not (Test-Path $python)) {
    Fail "backend\.venv\Scripts\python.exe is missing" "see docs\manual\manual-fa.pdf (section 5: backend setup)"
}
if (-not (Test-Path (Join-Path $frontend "node_modules"))) {
    Fail "frontend\node_modules is missing" "run: cd frontend && pnpm install"
}
if (-not (Test-PortFree 8000)) { Fail "port 8000 is busy" "stop whatever is using it (a previous runserver?)" }
if (-not (Test-PortFree 5173)) { Fail "port 5173 is busy" "stop whatever is using it (a previous pnpm dev?)" }
Ok "interpreter, node_modules, ports 8000 and 5173"

if (-not $NoMigrate) {
    # Run from backend/: `manage.py` is resolved against the working directory, so calling it from the
    # repository root would fail with the very error the README warns about.
    Push-Location $backend
    $migrate = & $python manage.py migrate --noinput 2>&1
    $migrateCode = $LASTEXITCODE
    Pop-Location
    if ($migrateCode -ne 0) { Fail "migrations failed" (($migrate | ForEach-Object { "$_" }) -join "`n") }
    Ok "migrations applied"
}

# ---------------------------------------------------------------------------
# Both servers, in this console
# ---------------------------------------------------------------------------
Say "starting Django (API + admin) and Vite (SPA)"
$django = Start-Process -FilePath $python `
    -ArgumentList @("manage.py", "runserver", "127.0.0.1:8000") `
    -WorkingDirectory $backend -NoNewWindow -PassThru
$vite = Start-Process -FilePath "cmd.exe" `
    -ArgumentList @("/c", "pnpm dev") `
    -WorkingDirectory $frontend -NoNewWindow -PassThru

function Stop-Both {
    foreach ($process in @($django, $vite)) {
        if ($null -ne $process -and -not $process.HasExited) {
            # /T: runserver's autoreloader and pnpm's node child are separate processes.
            & taskkill.exe /T /F /PID $process.Id 2>&1 | Out-Null
        }
    }
}

try {
    $deadline = (Get-Date).AddSeconds(60)
    while ((Get-Date) -lt $deadline) {
        if ((Test-Url "$backendUrl/health/") -and (Test-Url $frontendUrl)) { break }
        Start-Sleep -Milliseconds 750
    }

    if (Test-Url "$backendUrl/health/") { Ok "backend  : $backendUrl   (API docs: $backendUrl/api/docs/)" }
    else { Fail "the API did not answer within 60s" "run it alone: cd backend; .venv\Scripts\python manage.py runserver" }

    if (Test-Url $frontendUrl) { Ok "frontend : $frontendUrl" }
    else { Fail "Vite did not answer within 60s" "run it alone: cd frontend; pnpm dev" }

    Write-Host ""
    Say "READY - open $frontendUrl    (Ctrl+C stops both)"
    Write-Host ""

    # Supervise: Ctrl+C in this console reaches both children, and either one dying stops the pair.
    while ($true) {
        Start-Sleep -Seconds 1
        if ($django.HasExited) { Say "Django exited (code $($django.ExitCode)); stopping Vite"; break }
        if ($vite.HasExited) { Say "Vite exited (code $($vite.ExitCode)); stopping Django"; break }
    }
}
finally {
    Stop-Both
}
