$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".env")) {
    Write-Host "Missing backend .env file." -ForegroundColor Red
    Write-Host "Copy .env.example to .env and enter your SQL Server username and password."
    exit 1
}

Get-Content ".env" | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $parts = $line -split "=", 2
        [Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), "Process")
    }
}

if (-not $env:DB_USERNAME -or -not $env:DB_PASSWORD) {
    Write-Host "DB_USERNAME and DB_PASSWORD must be set in .env." -ForegroundColor Red
    exit 1
}

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    Write-Host "Java 21 or later is required. Install a JDK and try again." -ForegroundColor Red
    exit 1
}

Write-Host "Starting JSNU Lost & Found backend on http://localhost:8080 ..."
& .\mvnw.cmd spring-boot:run
