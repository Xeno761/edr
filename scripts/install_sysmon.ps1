<#
.SYNOPSIS
    Install Sysmon for APEX-EDR

.DESCRIPTION
    Downloads and installs Sysmon with APEX-EDR configuration.
    Also updates Sysmon config if already installed.
#>

# Check admin privileges
if (-NOT ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "[!] This script requires Administrator privileges" -ForegroundColor Red
    Write-Host "[!] Re-run as Administrator" -ForegroundColor Red
    exit 1
}

Write-Host "╔═══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  APEX-EDR: Sysmon Installation                ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Paths
$sysmonUrl = "https://download.sysinternals.com/files/Sysmon.zip"
$sysmonZip = "$env:TEMP\Sysmon.zip"
$sysmonDir = "C:\Sysmon"
$sysmonExe = "$sysmonDir\Sysmon64.exe"

# Config path (relative to script location)
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptRoot
$configPath = Join-Path $projectRoot "config\sysmon_config.xml"

Write-Host "[*] Config path: $configPath" -ForegroundColor Gray

# Check if Sysmon is already installed
$sysmonService = Get-Service -Name "Sysmon64" -ErrorAction SilentlyContinue
if (-not $sysmonService) {
    $sysmonService = Get-Service -Name "Sysmon" -ErrorAction SilentlyContinue
}

if ($sysmonService) {
    Write-Host "[*] Sysmon is already installed (Status: $($sysmonService.Status))" -ForegroundColor Yellow
    
    # Just update the config
    if (Test-Path $configPath) {
        Write-Host "[+] Updating Sysmon configuration..." -ForegroundColor Yellow
        
        # Find sysmon executable
        $sysmonExePath = (Get-Command Sysmon64.exe -ErrorAction SilentlyContinue)?.Source
        if (-not $sysmonExePath) {
            $sysmonExePath = "$sysmonDir\Sysmon64.exe"
        }
        
        if (Test-Path $sysmonExePath) {
            & $sysmonExePath -c "$configPath"
            Write-Host "[✓] Sysmon configuration updated" -ForegroundColor Green
        } else {
            Write-Host "[!] Sysmon executable not found at $sysmonExePath" -ForegroundColor Yellow
        }
    }
    
    Write-Host ""
    Write-Host "[✓] Sysmon is ready for APEX-EDR" -ForegroundColor Green
    exit 0
}

# Download Sysmon
Write-Host "[1/3] Downloading Sysmon from Sysinternals..." -ForegroundColor Yellow

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $sysmonUrl -OutFile $sysmonZip -UseBasicParsing
    Write-Host "[✓] Sysmon downloaded to $sysmonZip" -ForegroundColor Green
} catch {
    Write-Host "[!] Failed to download Sysmon: $_" -ForegroundColor Red
    Write-Host "[!] Please download manually from: $sysmonUrl" -ForegroundColor Yellow
    exit 1
}

# Extract
Write-Host "[2/3] Extracting Sysmon..." -ForegroundColor Yellow

if (Test-Path $sysmonDir) {
    Remove-Item -Path $sysmonDir -Recurse -Force
}

New-Item -ItemType Directory -Path $sysmonDir -Force | Out-Null
Expand-Archive -Path $sysmonZip -DestinationPath $sysmonDir -Force
Write-Host "[✓] Sysmon extracted to $sysmonDir" -ForegroundColor Green

# Install with config
Write-Host "[3/3] Installing Sysmon with APEX-EDR configuration..." -ForegroundColor Yellow

if (-not (Test-Path $sysmonExe)) {
    Write-Host "[!] Sysmon64.exe not found at $sysmonExe" -ForegroundColor Red
    exit 1
}

if (Test-Path $configPath) {
    Write-Host "[*] Using config: $configPath" -ForegroundColor Gray
    & $sysmonExe -accepteula -i "$configPath"
} else {
    Write-Host "[!] WARNING: Config not found at $configPath" -ForegroundColor Yellow
    Write-Host "[!] Installing with default configuration..." -ForegroundColor Yellow
    & $sysmonExe -accepteula -i
}

# Verify installation
Start-Sleep -Seconds 3
$service = Get-Service -Name Sysmon64 -ErrorAction SilentlyContinue

if ($service -and $service.Status -eq 'Running') {
    Write-Host ""
    Write-Host "[✓] Sysmon installed and running!" -ForegroundColor Green
    Write-Host "[✓] Sysmon is now collecting events for APEX-EDR" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Events being captured:" -ForegroundColor Cyan
    Write-Host "    - Event ID 1:  Process Creation" -ForegroundColor White
    Write-Host "    - Event ID 3:  Network Connections" -ForegroundColor White
    Write-Host "    - Event ID 8:  CreateRemoteThread (Process Injection)" -ForegroundColor White
    Write-Host "    - Event ID 10: Process Access (LSASS)" -ForegroundColor White
    Write-Host "    - Event ID 11: File Creation" -ForegroundColor White
    Write-Host "    - Event ID 13: Registry Set Value" -ForegroundColor White
    Write-Host "    - Event ID 22: DNS Queries" -ForegroundColor White
} else {
    Write-Host "[!] Sysmon installation may have failed" -ForegroundColor Red
    Write-Host "[!] Check Event Viewer > Applications and Services Logs > Microsoft > Windows > Sysmon" -ForegroundColor Yellow
}

Write-Host ""
