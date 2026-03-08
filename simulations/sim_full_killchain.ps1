# APEX-EDR Complete Kill Chain Attack Simulation Script
# This script simulates a full attack chain with correct event IDs for all detection rules
# Run from PowerShell as Administrator on Windows
# Usage: .\sim_full_killchain.ps1 -ApiUrl "http://localhost:8000/api"

param(
    [string]$ApiUrl = "http://localhost:8000/api",
    [int]$DelayMs = 2000,  # Delay to prevent duplicate detections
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
        # Use local Windows time instead of UTC
        $EventData["timestamp"] = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss")
        $EventData["computer"] = $env:COMPUTERNAME
        $EventData["user"] = "$env:USERDOMAIN\$env:USERNAME"
        
        $json = $EventData | ConvertTo-Json -Compress
        $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" `
            -Method Post `
            -Body $json `
            -ContentType "application/json" `
            -TimeoutSec 10
        
        Write-SimulationLog "Sent: $($EventData.event_id) - $EventType" "INFO"
        if ($Verbose) {
            Write-SimulationLog "  Data: $($EventData | ConvertTo-Json -Compress)" "INFO"
        }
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
# ============================================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Red
Write-Host "  APEX-EDR COMPLETE KILL CHAIN SIMULATION" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Red
Write-Host ""

Write-SimulationLog "Starting full kill chain simulation: $env:COMPUTERNAME" "CRITICAL"
Write-SimulationLog "API: $ApiUrl" "INFO"
Write-Host ""

# ============================================================================
# STAGE 1: INITIAL ACCESS & EXECUTION
# ============================================================================

# ATTACK 1: ENCODED POWERSHELL (T1059.001) - APEX-002
Write-SimulationLog "[1/12] Encoded PowerShell Execution (T1059.001)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1001
    parent_process_name = "cmd.exe"
    parent_process_pid = 501
    command_line = "powershell.exe -nop -w hidden -enc JABjAGwAQQBDAEEAZABtAGkAbgBpAHQAQQBkAG0AaQBuAGkAdABhAGwAZQByAGEAbgB0AD0AIgBNAGUAZABhAGwAcwAiADsAJABjAGEAYwBoAG0AZQBuAHMAPQBBAGwAZQByAFMAZQBjAHUAdABpAG8AbgBDAG8AbgB2AGUAcgBzAC4ARgBvAHIAYwBFAG4AYwByAGkAcAA7ACQAYwBhAGMAaABtAGUAbgBzAC4ARgBvAHIAYwBFAG4AYwByAGkAcAAuAFAAcgBvAGMAZQBzAHMAaQBvAG4ATgBvAFAAYQB0AGkAYwBzAA=="
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ATTACK 2: SUSPICIOUS POWERSHELL (T1059.001) - APEX-010
Write-SimulationLog "[2/12] Suspicious PowerShell Execution (T1059.001)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1002
    parent_process_name = "explorer.exe"
    parent_process_pid = 502
    command_line = "powershell.exe -NoP -NonI -W Hidden -Command Invoke-Mimikatz -DumpCreds"
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ATTACK 3: WMI EXECUTION (T1047) - APEX-005
# The rule looks for processes spawned BY wmiprvse.exe (parent_process_name)
Write-SimulationLog "[3/12] WMI Remote Process Execution (T1047)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1202
    parent_process_name = "wmiprvse.exe"
    parent_process_pid = 1201
    command_line = "powershell.exe -NoP -W Hidden -Command Get-WmiObject -Class Win32_Process"
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ============================================================================
# STAGE 2: PERSISTENCE
# ============================================================================

# ATTACK 4: REGISTRY RUN KEY (T1547.001) - APEX-004
Write-SimulationLog "[4/12] Registry Run Key Modification (T1547.001)" "CRITICAL"
Invoke-SimulateEvent -EventType "RegistryEvent" -EventData @{
    event_id = 13
    event_type = "RegistryEvent"
    target_object = "HKCU\Software\Microsoft\Windows\CurrentVersion\Run"
    details = "WindowsUpdate Manager"
    process_name = "reg.exe"
    process_path = "C:\Windows\System32\reg.exe"
    process_pid = 1301
    parent_process_name = "powershell.exe"
    parent_process_pid = 1001
    command_line = "reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Run /v WindowsUpdate /t REG_SZ /d C:\Temp\update.exe /f"
    image = "C:\Windows\System32\reg.exe"
}

# ATTACK 5: SCHEDULED TASK (T1053.005) - APEX-009
Write-SimulationLog "[5/12] Scheduled Task Creation (T1053.005)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "schtasks.exe"
    process_path = "C:\Windows\System32\schtasks.exe"
    process_pid = 1302
    parent_process_name = "cmd.exe"
    parent_process_pid = 503
    command_line = "schtasks /create /tn WindowsUpdate /tr C:\Temp\update.exe /sc daily /st 09:00"
    image = "C:\Windows\System32\schtasks.exe"
}

# ============================================================================
# STAGE 3: PRIVILEGE ESCALATION & CREDENTIAL ACCESS
# ============================================================================

# ATTACK 6: PROCESS INJECTION (T1055) - APEX-003
Write-SimulationLog "[6/12] Process Injection (T1055)" "CRITICAL"
Invoke-SimulateEvent -EventType "CreateRemoteThread" -EventData @{
    event_id = 8
    event_type = "CreateRemoteThread"
    process_name = "notepad.exe"
    process_path = "C:\Windows\System32\notepad.exe"
    process_pid = 1401
    parent_process_name = "explorer.exe"
    parent_process_pid = 504
    source_image = "C:\Malware\injector.exe"
    target_image = "C:\Windows\System32\notepad.exe"
    start_address = "0x0000000140001000"
    image = "C:\Malware\injector.exe"
}

# ATTACK 7: LSASS ACCESS (T1003.001) - APEX-001
# Note: This uses event_id 10 (ProcessAccess) with correct target_image
Write-SimulationLog "[7/12] LSASS Memory Access (T1003.001)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessAccess" -EventData @{
    event_id = 10
    event_type = "ProcessAccess"
    process_name = "mimikatz.exe"
    process_path = "C:\Temp\mimikatz.exe"
    process_pid = 1402
    parent_process_name = "cmd.exe"
    parent_process_pid = 505
    source_image = "C:\Temp\mimikatz.exe"
    target_image = "C:\Windows\System32\lsass.exe"
    granted_access = "0x1010"
    image = "C:\Temp\mimikatz.exe"
}

# ATTACK 8: SAM ACCESS (T1003.002) - APEX-007
Write-SimulationLog "[8/12] SAM Database Access (T1003.002)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "reg.exe"
    process_path = "C:\Windows\System32\reg.exe"
    process_pid = 1403
    parent_process_name = "cmd.exe"
    parent_process_pid = 506
    command_line = "reg save HKLM\SAM C:\Temp\sam.hive"
    image = "C:\Windows\System32\reg.exe"
}

# ============================================================================
# STAGE 4: DEFENSE EVASION
# ============================================================================

# ATTACK 9: DISABLE DEFENSES (T1562.001) - APEX-008
# This needs to be a registry event with event_id 13
Write-SimulationLog "[9/12] Disable Windows Defender (T1562.001)" "CRITICAL"
Invoke-SimulateEvent -EventType "RegistryEvent" -EventData @{
    event_id = 13
    event_type = "RegistryEvent"
    target_object = "HKLM\SOFTWARE\Policies\Microsoft\Windows Defender\DisableAntiSpyware"
    details = "1"
    process_name = "powershell.exe"
    process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    process_pid = 1501
    parent_process_name = "cmd.exe"
    parent_process_pid = 507
    command_line = "Set-MpPreference -DisableRealtimeMonitoring $true"
    image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
}

# ============================================================================
# STAGE 5: COMMAND & CONTROL
# ============================================================================

# ATTACK 10: SUSPICIOUS NETWORK CONNECTION - APEX-006
Write-SimulationLog "[10/12] Suspicious Network Connection (T1071)" "CRITICAL"
Invoke-SimulateEvent -EventType "NetworkConnection" -EventData @{
    event_id = 3
    event_type = "NetworkConnection"
    process_name = "malware.exe"
    process_path = "C:\Temp\malware.exe"
    process_pid = 1601
    parent_process_name = "powershell.exe"
    parent_process_pid = 1003
    destination_ip = "192.168.1.100"
    destination_port = 4444
    protocol = "TCP"
    image = "C:\Temp\malware.exe"
}

# ============================================================================
# STAGE 6: DISCOVERY
# ============================================================================

# ATTACK 11: SYSTEM ENUMERATION - APEX-011
Write-SimulationLog "[11/12] System Discovery (T1087)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "whoami.exe"
    process_path = "C:\Windows\System32\whoami.exe"
    process_pid = 1701
    parent_process_name = "cmd.exe"
    parent_process_pid = 508
    command_line = "whoami /all"
    image = "C:\Windows\System32\whoami.exe"
}

# ============================================================================
# STAGE 7: LATERAL MOVEMENT
# ============================================================================

# ATTACK 12: PASS THE HASH - APEX-012
Write-SimulationLog "[12/12] Lateral Movement - Pass the Hash (T1550.002)" "CRITICAL"
Invoke-SimulateEvent -EventType "ProcessCreate" -EventData @{
    event_id = 1
    process_name = "cmd.exe"
    process_path = "C:\Windows\System32\cmd.exe"
    process_pid = 1801
    parent_process_name = "powershell.exe"
    parent_process_pid = 1004
    command_line = "cmd.exe /c at \\192.168.1.50 09:00 C:\Temp\backdoor.exe"
    image = "C:\Windows\System32\cmd.exe"
}

# ============================================================================
# SUMMARY
# ============================================================================

Write-Host ""
Write-SimulationLog "========================================" "SUCCESS"
Write-SimulationLog "  KILL CHAIN SIMULATION COMPLETE" "SUCCESS"
Write-SimulationLog "========================================" "SUCCESS"
Write-Host ""
Write-SimulationLog "Sent 12 attack events across all MITRE ATT&CK tactics:" "INFO"
Write-SimulationLog "  - Execution: Encoded PowerShell, Suspicious PowerShell, WMI" "INFO"
Write-SimulationLog "  - Persistence: Registry Run Key, Scheduled Task" "INFO"
Write-SimulationLog "  - Privilege Escalation: Process Injection" "INFO"
Write-SimulationLog "  - Credential Access: LSASS Access, SAM Access" "INFO"
Write-SimulationLog "  - Defense Evasion: Disable Windows Defender" "INFO"
Write-SimulationLog "  - Command & Control: Network Connection" "INFO"
Write-SimulationLog "  - Discovery: System Enumeration" "INFO"
Write-SimulationLog "  - Lateral Movement: Pass the Hash" "INFO"
Write-Host ""
Write-SimulationLog "Check APEX-EDR dashboard for detections!" "SUCCESS"
Write-SimulationLog "All 12 attacks should trigger detection rules" "SUCCESS"
Write-Host ""
