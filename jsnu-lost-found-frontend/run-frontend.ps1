$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js 20 or later is required. Install Node.js, then reopen PowerShell." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing frontend dependencies..."
    npm install
}

Write-Host "Starting JSNU Lost & Found frontend at http://localhost:5173 ..."
npm run dev -- --host 0.0.0.0
