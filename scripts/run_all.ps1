#!/usr/bin/env pwsh
# APEX-EDR One-Click Startup Script
# Starts both backend and frontend servers

$ErrorActionPreference = "Stop"

# Colors
function Write-Success { param($msg) Write-Host "✅ $msg" -ForegroundColor Green }
function Write-Info { param($msg) Write-Host "ℹ️  $msg" -ForegroundColor Cyan }
function Write-Warn { param($msg) Write-Host "⚠️  $msg" -ForegroundColor Yellow }
function Write-Err { param($msg) Write-Host "❌ $msg" -ForegroundColor Red }

Write-Host "`n🚀 APEX-EDR One-Click Startup`n" -ForegroundColor Magenta
Write-Host "=========================================`n" -ForegroundColor Magenta

$projectRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"

# Find Python
Write-Info "Detecting Python..."
$pythonCmd = $null
$pythonCommands = @("python3", "python", "py")
foreach ($cmd in $pythonCommands) {
    try {
        $result = & $cmd --version 2>&1
        if ($LASTEXITCODE -eq 0 -and $result -match "Python") {
            $pythonCmd = $cmd
            break
        }
    } catch { continue }
}

if (-not $pythonCmd) {
    Write-Err "Python not found. Run setup_backend.ps1 first."
    exit 1
}

# Find Node
Write-Info "Detecting Node.js..."
$nodeCmd = $null
$nodeCommands = @("node", "nodejs")
foreach ($cmd in $nodeCommands) {
    try {
        $result = & $cmd --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            $nodeCmd = $cmd
            break
        }
    } catch { continue }
}

if (-not $nodeCmd) {
    Write-Warn "Node.js not found. Frontend may not start."
}

# Check if venv exists
$venvDir = Join-Path $backendDir ".venv"
$runningOnWindows = $IsWindows -or ($env:OS -eq "Windows_NT")
$venvPython = if ($runningOnWindows) { 
    Join-Path $venvDir "Scripts\python.exe" 
} else { 
    Join-Path $venvDir "bin\python" 
}

# Start Backend
Write-Info "Starting Backend server..."
$backendScript = Join-Path $backendDir "main.py"

if (Test-Path $venvPython) {
    $backendProcess = Start-Process -FilePath $venvPython -ArgumentList "-m", "uvicorn", "main:app", "--reload", "--host", "0.0.0.0", "--port", "8000" -WorkingDirectory $backendDir -PassThru -NoNewWindow
} else {
    Write-Warn "Virtual environment not found. Using system Python."
    $backendProcess = Start-Process -FilePath $pythonCmd -ArgumentList "-m", "uvicorn", "main:app", "--reload", "--host", "0.0.0.0", "--port", "8000" -WorkingDirectory $backendDir -PassThru -NoNewWindow
}

# Wait for backend
Write-Info "Waiting for backend to be ready..."
$backendReady = $false
$maxWait = 30
$waited = 0

while ($waited -lt $maxWait) {
    Start-Sleep -Seconds 1
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -TimeoutSec 2 -UseBasicParsing -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            $backendReady = $true
            break
        }
    } catch { }
    $waited++
}

if ($backendReady) {
    Write-Success "Backend ready at http://localhost:8000"
} else {
    Write-Warn "Backend may still be starting..."
}

# Start Frontend
if ($nodeCmd -and (Test-Path (Join-Path $frontendDir "package.json"))) {
    Write-Info "Starting Frontend server..."
    
    # Check if node_modules exists
    $nodeModules = Join-Path $frontendDir "node_modules"
    if (-not (Test-Path $nodeModules)) {
        Write-Info "Installing frontend dependencies..."
        & $nodeCmd (Join-Path $frontendDir "npm") install
    }
    
    $frontendProcess = Start-Process -FilePath $nodeCmd -ArgumentList "npm", "start" -WorkingDirectory $frontendDir -PassThru -NoNewWindow
    Write-Success "Frontend starting at http://localhost:3000"
} else {
    Write-Warn "Frontend dependencies not installed. Run setup_frontend.ps1"
}

# Summary
Write-Host "`n=========================================" -ForegroundColor Magenta
Write-Success "APEX-EDR is running!"
Write-Host "`n📍 URLs:" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   Backend:  http://localhost:8000" -ForegroundColor White
Write-Host "   API Docs: http://localhost:8000/docs" -ForegroundColor White
Write-Host "`n📝 To see data, run a simulation script:" -ForegroundColor Cyan
Write-Host "   ./simulations/sim_full_attack_chain.ps1" -ForegroundColor White
Write-Host "`nPress Ctrl+C to stop all servers`n" -ForegroundColor Yellow
Write-Host "=========================================`n" -ForegroundColor Magenta

# Wait for interrupt
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
} finally {
    Write-Info "Stopping servers..."
    if ($backendProcess) { Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue }
    if ($frontendProcess) { Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue }
    Write-Success "Servers stopped"
}
