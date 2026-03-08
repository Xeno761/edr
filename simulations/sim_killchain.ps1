# APEX-EDR Kill Chain Attack Simulation Script
# This script simulates ALL attack types to ensure detection
# Run from PowerShell as Administrator on Windows

param(
    [string]$ApiUrl = "http://localhost:8000/api",
    [int]$DelayMs = 1500,  # Increased delay to prevent duplicate detections
    [switch]$Verbose
)

$ErrorActionPreference = "Continue"

function Write-SimulationLog {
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
        
        Write-SimulationLog "Sent: $($EventData.event_id) - $EventType" "INFO"
        Start-Sleep -Milliseconds $DelayMs
        return $true
    }
    catch {
        Write-SimulationLog "Failed: $_" "WARNING"
        return $false
    }
}

# ============================================================================
# ATTACK CHAIN SIMULATION - MITRE ATT&CK Framework
# This simulation sends events that will match ALL detection rules
# With increased delay to prevent duplicate detections
# ============================================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Red
Write-Host "  APEX-EDR KILL CHAIN ATTACK SIMULATION" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Red
Write-Host ""

Write-SimulationLog "Starting kill chain simulation: $env:COMPUTERNAME" "CRITICAL"
Write-SimulationLog "API: $ApiUrl" "INFO"
Write-Host ""

# ============================================================================
# Each attack is sent once with delay to prevent duplicates
# ============================================================================

# ATTACK 1: ENCODED POWERSHELL (APEX-002)
Write-SimulationLog "[1] Encoded PowerShell Execution" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1001
    parent_process_name = "cmd.exe"
    parent_process_pid = 501
    command_line = "powershell.exe -nop -w hidden -enc JABjAGwAQQBDA..."
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ATTACK 2: SYSTEM DISCOVERY (APEX-011)
Write-SimulationLog "[2] System Discovery via Built-in Tools" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "whoami.exe"
    process_path = "C:\Windows\System32\whoami.exe"
    process_pid = 1101
    parent_process_name = "cmd.exe"
    parent_process_pid = 900
    command_line = "whoami /all"
    image = "C:\Windows\System32\whoami.exe"
}

# ATTACK 3: WMI EXECUTION (APEX-005)
Write-SimulationLog "[3] WMI Remote Process Execution" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1202
    parent_process_name = "wmiprvse.exe"
    parent_process_pid = 1201
    command_line = "powershell.exe Get-Process"
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ATTACK 4: SCHEDULED TASK (APEX-009)
Write-SimulationLog "[4] Suspicious Scheduled Task Creation" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "schtasks.exe"
    process_path = "C:\Windows\System32\schtasks.exe"
    process_pid = 1301
    parent_process_name = "powershell.exe"
    parent_process_pid = 1001
    command_line = "schtasks /create /tn BadTask /tr C:\Malware\payload.exe /sc daily"
    image = "C:\Windows\System32\schtasks.exe"
}

# ATTACK 5: PROCESS INJECTION (APEX-003)
Write-SimulationLog "[5] Process Injection" "CRITICAL"
Invoke-SimulateEvent -EventType "CreateRemoteThread" -EventData @{
    event_id = 8
    event_type = "CreateRemoteThread"
    process_name = "malware.exe"
    process_path = "C:\Malware\malware.exe"
    process_pid = 1501
    parent_process_name = "powershell.exe"
    parent_process_pid = 1001
    source_image = "C:\Malware\malware.exe"
    target_image = "C:\Windows\System32\notepad.exe"
    start_address = "0x12345678"
}

# ATTACK 6: REGISTRY PERSISTENCE (APEX-004)
Write-SimulationLog "[6] Registry Run Key Modification" "CRITICAL"
Invoke-SimulateEvent -EventType "RegistryEvent" -EventData @{
    event_id = 13
    event_type = "RegistryEvent"
    target_object = "HKCU\Software\Microsoft\Windows\CurrentVersion\Run"
    details = "MaliciousEntry"
    process_name = "reg.exe"
    process_path = "C:\Windows\System32\reg.exe"
    process_pid = 1601
    parent_process_name = "powershell.exe"
    parent_process_pid = 1001
    command_line = "reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Run /v Malware /t REG_SZ /d C:\Malware\payload.exe"
}

# ATTACK 7: NETWORK CONNECTION (APEX-006)
Write-SimulationLog "[7] Suspicious Outbound Network Connection" "CRITICAL"
Invoke-SimulateEvent -EventType "NetworkConnection" -EventData @{
    event_id = 3
    event_type = "NetworkConnection"
    process_name = "malware.exe"
    process_path = "C:\Malware\malware.exe"
    process_pid = 1701
    parent_process_name = "powershell.exe"
    parent_process_pid = 1001
    destination_ip = "192.168.1.100"
    destination_port = 4444
    protocol = "TCP"
    image = "C:\Malware\malware.exe"
}

# ATTACK 8: DISABLE SECURITY TOOLS (APEX-008)
Write-SimulationLog "[8] Disable Security Tools" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "net.exe"
    process_path = "C:\Windows\System32\net.exe"
    process_pid = 1801
    parent_process_name = "cmd.exe"
    parent_process_pid = 900
    command_line = "net stop WinDefend"
    image = "C:\Windows\System32\net.exe"
}

# ATTACK 9: SAM ACCESS (APEX-007)
Write-SimulationLog "[9] SAM Database Access" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "reg.exe"
    process_path = "C:\Windows\System32\reg.exe"
    process_pid = 1901
    parent_process_name = "cmd.exe"
    parent_process_pid = 900
    command_line = "reg save HKLM\SAM C:\Temp\sam.reg"
    image = "C:\Windows\System32\reg.exe"
}

# ATTACK 10: LSASS ACCESS (APEX-001)
Write-SimulationLog "[10] LSASS Memory Access" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "mimikatz.exe"
    process_path = "C:\Temp\mimikatz.exe"
    process_pid = 1401
    parent_process_name = "cmd.exe"
    parent_process_pid = 900
    command_line = "mimikatz.exe privilege::debug sekurlsa::logonpasswords"
    image = "C:\Temp\mimikatz.exe"
}

# ============================================================================
# SUMMARY
# ============================================================================

Write-Host ""
Write-SimulationLog "========================================" "SUCCESS"
Write-SimulationLog "  ATTACK CHAIN SIMULATION COMPLETE" "SUCCESS"
Write-SimulationLog "========================================" "SUCCESS"
Write-Host ""
Write-SimulationLog "Sent 10 unique attack events" "INFO"
Write-SimulationLog "Each detection should appear ONCE" "INFO"
Write-Host ""
Write-SimulationLog "Check APEX-EDR dashboard!" "SUCCESS"
Write-Host ""
