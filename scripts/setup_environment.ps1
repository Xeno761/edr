<#
.SYNOPSIS
    Complete APEX-EDR Environment Setup

.DESCRIPTION
    Sets up Python dependencies, initializes database, and prepares environment
#>

# Check admin privileges
if (-NOT ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "[!] This script requires Administrator privileges" -ForegroundColor Red
    exit 1
}

Write-Host "╔═══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  APEX-EDR: Environment Setup                  ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$projectRoot = Split-Path -Parent $PSScriptRoot

# Step 1: Check Python
Write-Host "[1/4] Checking Python installation..." -ForegroundColor Yellow

try {
    $pythonVersion = python --version 2>&1
    Write-Host "[✓] Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "[!] Python not found. Please install Python 3.8 or higher" -ForegroundColor Red
    exit 1
}

# Step 2: Install Python dependencies
Write-Host "[2/4] Installing Python dependencies..." -ForegroundColor Yellow

Set-Location "$projectRoot\backend"

try {
    pip install -r requirements.txt
    Write-Host "[✓] Python dependencies installed" -ForegroundColor Green
} catch {
    Write-Host "[!] Failed to install dependencies: $_" -ForegroundColor Red
    exit 1
}

# Step 3: Initialize database
Write-Host "[3/4] Initializing database..." -ForegroundColor Yellow

try {
    python -c "from storage.database import Database; Database().initialize()"
    Write-Host "[✓] Database initialized" -ForegroundColor Green
} catch {
    Write-Host "[!] Failed to initialize database: $_" -ForegroundColor Red
    exit 1
}

# Step 4: Create directories
Write-Host "[4/4] Creating directories..." -ForegroundColor Yellow

$dirs = @("$projectRoot\backenddata", "$projectRoot\backendlogs")

foreach ($dir in $dirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}

Write-Host "[✓] Directories created" -ForegroundColor Green

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  APEX-EDR Environment Setup Complete!         ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Install Sysmon: .scriptsinstall_sysmon.ps1" -ForegroundColor White
Write-Host "  2. Start backend: cd backend && python main.py" -ForegroundColor White
Write-Host "  3. Run simulations: cd simulations && python sim_lsass_access.py" -ForegroundColor White
Write-Host ""