# APEX-EDR Ransomware Kill Chain Simulation
# This script simulates a full ransomware attack chain
# Run from PowerShell as Administrator on Windows

param(
    [string]$ApiUrl = "http://localhost:8000/api",
    [int]$DelayMs = 2000,  # 2 seconds between stages
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"

function Write-RansomLog {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = Get-Date -Format "HH:mm:ss"
    $color = switch ($Level) {
        "INFO"    { "Cyan" }
        "SUCCESS" { "Green" }
        "WARNING" { "Yellow" }
        "CRITICAL" { "Red" }
        default   { "White" }
    }
    Write-Host "[$timestamp] [$Level] $Message" -ForegroundColor $color
}

function Invoke-SimulateEvent {
    param(
        [string]$EventType,
        [hashtable]$EventData
    )
    
    try {
        $EventData["event_type"] = $EventType
        $EventData["timestamp"] = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        $EventData["computer"] = $env:COMPUTERNAME
        $EventData["user"] = "$env:USERDOMAIN\$env:USERNAME"
        
        $json = $EventData | ConvertTo-Json -Compress
        $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" `
            -Method Post `
            -Body $json `
            -ContentType "application/json" `
            -TimeoutSec 10
        
        Write-RansomLog "Sent: $EventType" "INFO"
        Start-Sleep -Milliseconds $DelayMs
        return $true
    }
    catch {
        Write-RansomLog "Failed: $_" "WARNING"
        return $false
    }
}

# ============================================================================
# RANSOMWARE KILL CHAIN SIMULATION
# ============================================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Red
Write-Host "   APEX-EDR RANSOMWARE ATTACK CHAIN" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Red
Write-Host ""

Write-RansomLog "Starting RANSOMWARE attack simulation" "CRITICAL"
Write-RansomLog "Target: $env:COMPUTERNAME" "CRITICAL"
Write-Host ""

# ============================================================================
# STAGE 1: INITIAL ACCESS - Phishing Email
# ============================================================================
Write-RansomLog "[STAGE 1] INITIAL ACCESS - Phishing Email" "CRITICAL"

# User opens malicious email attachment
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "outlook.exe"
    process_path = "C:\Program Files\Microsoft Office\root\Office16\OUTLOOK.EXE"
    process_pid = 8001
    parent_process_name = "explorer.exe"
    parent_process_pid = 5012
    command_line = "outlook.exe /f malicious_invoice.eml"
    image = "C:\Program Files\Microsoft Office\root\Office16\OUTLOOK.EXE"
}

# ============================================================================
# STAGE 2: EXECUTION - Malicious Macro
# ============================================================================
Write-RansomLog "[STAGE 2] EXECUTION - Malicious Macro" "CRITICAL"

# Macro spawns PowerShell
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 8101
    parent_process_name = "outlook.exe"
    parent_process_pid = 8001
    command_line = "powershell.exe -nop -w hidden -enc JABjAGwA..."
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ============================================================================
# STAGE 3: PRIVILEGE ESCALATION
# ============================================================================
Write-RansomLog "[STAGE 3] PRIVILEGE ESCALATION" "CRITICAL"

# Ransomware tries to escalate privileges
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "whoami.exe"
    process_path = "C:\Windows\System32\whoami.exe"
    process_pid = 8201
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "whoami /all"
    image = "C:\Windows\System32\whoami.exe"
}

# ============================================================================
# STAGE 4: DISCOVERY - Find Files
# ============================================================================
Write-RansomLog "[STAGE 4] DISCOVERY - Find Sensitive Files" "CRITICAL"

# Ransomware scans for files to encrypt
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "dir.exe"
    process_path = "C:\Windows\System32\dir.exe"
    process_pid = 8301
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "dir C:\Users\*.* /s /b"
    image = "C:\Windows\System32\dir.exe"
}

# ============================================================================
# STAGE 5: DEFENSE EVASION - Disable Security
# ============================================================================
Write-RansomLog "[STAGE 5] DEFENSE EVASION - Disable Security" "CRITICAL"

# Ransomware disables Windows Defender
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "net.exe"
    process_path = "C:\Windows\System32\net.exe"
    process_pid = 8401
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "net stop WinDefend"
    image = "C:\Windows\System32\net.exe"
}

# ============================================================================
# STAGE 6: PERSISTENCE - Ensure Re-entry
# ============================================================================
Write-RansomLog "[STAGE 6] PERSISTENCE - Registry Run Key" "CRITICAL"

# Ransomware adds persistence
Invoke-SimulateEvent -EventType "RegistryEvent" -EventData @{
    event_id = 13
    event_type = "RegistryEvent"
    target_object = "HKCU\Software\Microsoft\Windows\CurrentVersion\Run"
    details = "RansomwareEntry"
    process_name = "reg.exe"
    process_path = "C:\Windows\System32\reg.exe"
    process_pid = 8501
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Run /v Ransomware /t REG_SZ /d C:\Windows\System32\ransomware.exe"
}

# ============================================================================
# STAGE 7: CREDENTIAL ACCESS - Steal Credentials
# ============================================================================
Write-RansomLog "[STAGE 7] CREDENTIAL ACCESS - LSASS" "CRITICAL"

# Ransomware dumps credentials
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "mimikatz.exe"
    process_path = "C:\Temp\mimikatz.exe"
    process_pid = 8601
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "mimikatz.exe privilege::debug sekurlsa::logonpasswords"
    image = "C:\Temp\mimikatz.exe"
}

# ============================================================================
# STAGE 8: LATERAL MOVEMENT - Spread to Network
# ============================================================================
Write-RansomLog "[STAGE 8] LATERAL MOVEMENT - WMI" "CRITICAL"

# Ransomware spreads via WMI
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "wmiprvse.exe"
    process_path = "C:\Windows\System32\wbem\wmiprvse.exe"
    process_pid = 8701
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "wmiprvse.exe"
    image = "C:\Windows\System32\wbem\wmiprvse.exe"
}

# ============================================================================
# STAGE 9: COLLECTION - Gather Data
# ============================================================================
Write-RansomLog "[STAGE 9] COLLECTION - Gather Sensitive Data" "CRITICAL"

# Ransomware copies sensitive files
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "xcopy.exe"
    process_path = "C:\Windows\System32\xcopy.exe"
    process_pid = 8801
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "xcopy C:\Users\* C:\Staging /E /I /H /Y"
    image = "C:\Windows\System32\xcopy.exe"
}

# ============================================================================
# STAGE 10: IMPACT - Encryption
# ============================================================================
Write-RansomLog "[STAGE 10] IMPACT - File Encryption" "CRITICAL"

# Ransomware encrypts files
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "ransomware.exe"
    process_path = "C:\Windows\System32\ransomware.exe"
    process_pid = 8901
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    command_line = "ransomware.exe -encrypt C:\Users\*.*"
    image = "C:\Windows\System32\ransomware.exe"
}

# ============================================================================
# STAGE 11: EXFILTRATION - C2 Communication
# ============================================================================
Write-RansomLog "[STAGE 11] EXFILTRATION - C2 Communication" "CRITICAL"

# Ransomware communicates with C2
Invoke-SimulateEvent -EventType "NetworkConnection" -EventData @{
    event_id = 3
    event_type = "NetworkConnection"
    process_name = "ransomware.exe"
    process_path = "C:\Windows\System32\ransomware.exe"
    process_pid = 8901
    parent_process_name = "powershell.exe"
    parent_process_pid = 8101
    destination_ip = "192.168.1.100"
    destination_port = 4444
    protocol = "TCP"
    image = "C:\Windows\System32\ransomware.exe"
}

# ============================================================================
# STAGE 12: IMPACT - Ransom Note
# ============================================================================
Write-RansomLog "[STAGE 12] IMPACT - Ransom Note" "CRITICAL"

# Ransomware drops ransom note
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "notepad.exe"
    process_path = "C:\Windows\System32\notepad.exe"
    process_pid = 8902
    parent_process_name = "ransomware.exe"
    parent_process_pid = 8901
    command_line = "notepad.exe README_RANSOM.txt"
    image = "C:\Windows\System32\notepad.exe"
}

# ============================================================================
# SUMMARY
# ============================================================================

Write-Host ""
Write-RansomLog "========================================" "CRITICAL"
Write-RansomLog "  RANSOMWARE ATTACK COMPLETE!" "CRITICAL"
Write-RansomLog "========================================" "CRITICAL"
Write-Host ""
Write-RansomLog "12 attack stages executed" "INFO"
Write-Host ""
Write-RansomLog "Expected Kill Chains:" "SUCCESS"
Write-Host "  - Execution + Defense Evasion + Persistence" -ForegroundColor Yellow
Write-Host "  - Discovery + Credential Access + Lateral Movement" -ForegroundColor Yellow
Write-Host "  - Collection + Impact + Exfiltration" -ForegroundColor Yellow
Write-Host "  - Full APT Chain" -ForegroundColor Yellow
Write-Host ""
Write-RansomLog "Check APEX-EDR dashboard!" "SUCCESS"
Write-Host ""
