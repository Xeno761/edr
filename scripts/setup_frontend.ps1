<#
.SYNOPSIS
    Setup APEX-EDR Frontend

.DESCRIPTION
    Installs Node.js dependencies and builds the frontend
#>

Write-Host "╔═══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  APEX-EDR: Frontend Setup                     ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$projectRoot = Split-Path -Parent $PSScriptRoot

# Check Node.js
Write-Host "[1/3] Checking Node.js installation..." -ForegroundColor Yellow

try {
    $nodeVersion = node --version 2>&1
    Write-Host "[✓] Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[!] Node.js not found. Please install Node.js 16+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Install dependencies
Write-Host "[2/3] Installing npm dependencies..." -ForegroundColor Yellow

Set-Location "$projectRoot\frontend"

try {
    npm install
    Write-Host "[✓] Dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "[!] Failed to install dependencies: $_" -ForegroundColor Red
    exit 1
}

# Create .env file
Write-Host "[3/3] Creating configuration..." -ForegroundColor Yellow

$envContent = "REACT_APP_API_URL=http://localhost:8000/api"
$envContent | Out-File -FilePath ".env" -Encoding UTF8

Write-Host "[✓] Configuration created" -ForegroundColor Green

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  APEX-EDR Frontend Setup Complete!           ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "To start the frontend:" -ForegroundColor Cyan
Write-Host "  cd frontend" -ForegroundColor White
Write-Host "  npm start" -ForegroundColor White
Write-Host ""
Write-Host "Frontend will run on: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""