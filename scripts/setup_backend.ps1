#!/usr/bin/env pwsh
# APEX-EDR Backend Setup Script
# Cross-platform PowerShell script for Windows/Mac/Linux

param(
    [switch]$SkipVirtualEnv,
    [switch]$Force
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-Success { param($msg) Write-Host "✅ $msg" -ForegroundColor Green }
function Write-Info { param($msg) Write-Host "ℹ️  $msg" -ForegroundColor Cyan }
function Write-Warn { param($msg) Write-Host "⚠️  $msg" -ForegroundColor Yellow }
function Write-Err { param($msg) Write-Host "❌ $msg" -ForegroundColor Red }

Write-Host "`n🎯 APEX-EDR Backend Setup`n" -ForegroundColor Magenta
Write-Host "=========================================`n" -ForegroundColor Magenta

# Step 1: Find Python
Write-Info "Detecting Python installation..."

$pythonCmd = $null

# Try different Python commands
$pythonCommands = @("python3", "python", "py")
foreach ($cmd in $pythonCommands) {
    try {
        $result = & $cmd --version 2>&1
        if ($LASTEXITCODE -eq 0 -and $result -match "Python") {
            $pythonCmd = $cmd
            Write-Success "Found: $result"
            break
        }
    } catch {
        continue
    }
}

if (-not $pythonCmd) {
    Write-Err "Python not found! Please install Python 3.8+ from https://python.org"
    exit 1
}

# Step 2: Check for venv module
Write-Info "Checking Python venv module..."
$venvCheck = & $pythonCmd -m venv --help 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Warn "Python venv module not available, using system Python"
}

# Step 3: Setup virtual environment
$backendDir = Split-Path -Parent $PSScriptRoot
if ($backendDir -match "scripts") {
    $backendDir = Split-Path -Parent $backendDir
}
$venvDir = Join-Path $backendDir "backend\.venv"

if ((Test-Path $venvDir) -and -not $Force) {
    Write-Success "Virtual environment already exists at $venvDir"
} else {
    Write-Info "Creating virtual environment..."
    
    if (Test-Path $venvDir) {
        Write-Info "Removing existing venv (--force flag)..."
        Remove-Item -Recurse -Force $venvDir
    }
    
    & $pythonCmd -m venv $venvDir
    if ($LASTEXITCODE -ne 0) {
        Write-Err "Failed to create virtual environment"
        exit 1
    }
    Write-Success "Virtual environment created"
}

# Step 4: Activate virtual environment
Write-Info "Activating virtual environment..."

if ($IsWindows -or $env:OS -eq "Windows_NT") {
    $activateScript = Join-Path $venvDir "Scripts\Activate.ps1"
} else {
    $activateScript = Join-Path $venvDir "bin\activate"
}

if (-not (Test-Path $activateScript)) {
    Write-Err "Activation script not found at $activateScript"
    exit 1
}

# Store original path
$env:VIRTUAL_ENV = $venvDir

# Activate based on OS
if ($IsWindows -or $env:OS -eq "Windows_NT") {
    & $activateScript
} else {
    source $activateScript
}

Write-Success "Virtual environment activated"

# Step 5: Upgrade pip
Write-Info "Upgrading pip..."
& $pythonCmd -m pip install --upgrade pip --quiet 2>$null

# Step 6: Install dependencies
Write-Info "Installing Python dependencies..."
$requirementsFile = Join-Path (Split-Path $PSScriptRoot -Parent) "backend\requirements.txt"

if (-not (Test-Path $requirementsFile)) {
    Write-Err "requirements.txt not found at $requirementsFile"
    exit 1
}

& $pythonCmd -m pip install -r $requirementsFile
if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to install dependencies"
    exit 1
}
Write-Success "Dependencies installed"

# Step 7: Verify installation
Write-Info "Verifying installation..."
$requiredPackages = @("fastapi", "uvicorn", "sqlite3")
$allInstalled = $true

foreach ($pkg in $requiredPackages) {
    $check = & $pythonCmd -m pip show $pkg 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Success "$pkg installed"
    } else {
        Write-Warn "$pkg not found as separate package (may be bundled)"
    }
}

# Step 8: Check database
Write-Info "Initializing database..."
$dbPath = Join-Path (Split-Path $PSScriptRoot -Parent) "backend\apex_edr.db"

if (-not (Test-Path $dbPath)) {
    Write-Info "Database will be created on first run"
} else {
    Write-Success "Database already exists"
}

# Summary
Write-Host "`n=========================================" -ForegroundColor Magenta
Write-Success "Backend setup complete!"
Write-Host "`nTo activate the environment manually:"
Write-Host "  Windows: .\backend\.venv\Scripts\Activate.ps1" -ForegroundColor Cyan
Write-Host "  Mac/Linux: source ./backend/.venv/bin/activate" -ForegroundColor Cyan
Write-Host "`nTo start the backend:"
Write-Host "  uvicorn main:app --reload --host 0.0.0.0 --port 8000" -ForegroundColor Cyan
Write-Host "`n=========================================`n" -ForegroundColor Magenta
