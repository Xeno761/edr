<#
.SYNOPSIS
    APEX-EDR Attack Simulation: Multi-Stage Attack Chain
    Simulates a complete attack sequence from execution to persistence

.DESCRIPTION
    This script executes multiple techniques in sequence to demonstrate
    APEX-EDR's correlation and kill-chain tracking capabilities.
    
    Attack Stages:
    1. Initial Access / Execution
    2. Credential Access (LSASS)
    3. Persistence (Registry Run Key)
    4. Defense Evasion (Process Injection)
    5. Lateral Movement (WMI)
    6. Collection (Data Staging)
    7. Command and Control
#>

param(
    [string]$ApiUrl = "http://localhost:8000/api"
)

Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Red
Write-Host "║  APEX-EDR: MULTI-STAGE ATTACK CHAIN SIMULATION           ║" -ForegroundColor Red
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Red
Write-Host ""
Write-Host "[*] This simulation demonstrates attack correlation and kill-chain tracking" -ForegroundColor Yellow
Write-Host "[*] Expected detections: 7+ alerts correlated into 1 attack chain" -ForegroundColor Yellow
Write-Host ""

Start-Sleep -Seconds 2

# Stage 1: Initial Execution (Encoded PowerShell)
Write-Host "═══ STAGE 1: EXECUTION ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1059.001 - PowerShell Encoded Command" -ForegroundColor White

try {
    $cmd = 'Write-Host "Initial Access" -ForegroundColor Green'
    $bytes = [System.Text.Encoding]::Unicode.GetBytes($cmd)
    $encoded = [Convert]::ToBase64String($bytes)
    
    $body = @{
        event_id = 1
        event_type = "ProcessCreate"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        process_name = "powershell.exe"
        process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
        process_pid = 4000
        parent_process_name = "cmd.exe"
        parent_process_pid = 2000
        command_line = "powershell.exe -EncodedCommand $encoded"
        image = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] Encoded PowerShell executed" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 2: Credential Access (LSASS Access)
Write-Host ""
Write-Host "═══ STAGE 2: CREDENTIAL ACCESS ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1003.001 - LSASS Memory" -ForegroundColor White

try {
    $body = @{
        event_id = 10
        event_type = "ProcessAccess"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        source_process = "mimikatz.exe"
        source_process_path = "C:\Temp\mimikatz.exe"
        source_process_pid = 4500
        target_process = "lsass.exe"
        target_process_pid = 600
        target_process_path = "C:\Windows\System32\lsass.exe"
        granted_access = "0x1F0FFF"
        call_trace = "ntdll.dll"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] LSASS access detected" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 3: Persistence (Registry Run Key)
Write-Host ""
Write-Host "═══ STAGE 3: PERSISTENCE ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1547.001 - Registry Run Keys" -ForegroundColor White

try {
    $body = @{
        event_id = 13
        event_type = "RegistryEvent"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        process_name = "reg.exe"
        process_path = "C:\Windows\System32\reg.exe"
        process_pid = 5000
        parent_process_name = "powershell.exe"
        parent_process_pid = 4000
        registry_key = "HKCU\Software\Microsoft\Windows\CurrentVersion\Run"
        registry_value_name = "UpdateManager"
        registry_value_data = "C:\Temp\malware.exe"
        target_object = "HKCU\Software\Microsoft\Windows\CurrentVersion\Run\UpdateManager"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] Registry persistence created" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 4: Defense Evasion (Process Injection)
Write-Host ""
Write-Host "═══ STAGE 4: DEFENSE EVASION ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1055.001 - Process Injection" -ForegroundColor White

try {
    $body = @{
        event_id = 8
        event_type = "CreateRemoteThread"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:%M:%S")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        source_process = "injector.exe"
        source_process_path = "C:\Temp\injector.exe"
        source_process_pid = 4800
        target_process = "explorer.exe"
        target_process_pid = 3200
        target_process_path = "C:\Windows\explorer.exe"
        thread_id = 5500
        start_address = "0x00007FF6E1234000"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] Process injection detected" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 5: Lateral Movement (WMI Execution)
Write-Host ""
Write-Host "═══ STAGE 5: LATERAL MOVEMENT ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1047 - WMI Remote Process Execution" -ForegroundColor White

try {
    $body = @{
        event_id = 1
        event_type = "ProcessCreate"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        process_name = "wmiprvse.exe"
        process_path = "C:\Windows\System32\wbem\wmiprvse.exe"
        process_pid = 7001
        parent_process_name = "powershell.exe"
        parent_process_pid = 4000
        command_line = "wmiprvse.exe -Embedding"
        image = "C:\Windows\System32\wbem\wmiprvse.exe"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] WMI execution detected" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 6: Collection (Data Staging)
Write-Host ""
Write-Host "═══ STAGE 6: COLLECTION ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1567 - Exfiltration Over Web Service" -ForegroundColor White

try {
    $body = @{
        event_id = 1
        event_type = "ProcessCreate"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        process_name = "zip.exe"
        process_path = "C:\Windows\System32\zip.exe"
        process_pid = 8000
        parent_process_name = "powershell.exe"
        parent_process_pid = 4000
        command_line = "zip.exe -r staging.zip C:\Users\*"
        image = "C:\Windows\System32\zip.exe"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] Data staging detected" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Stage 7: Command and Control (C2 Connection)
Write-Host ""
Write-Host "═══ STAGE 7: COMMAND AND CONTROL ═══" -ForegroundColor Cyan
Write-Host "[+] Technique: T1071.001 - Application Layer Protocol (DNS)" -ForegroundColor White

try {
    $body = @{
        event_id = 3
        event_type = "NetworkConnection"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        source_process = "powershell.exe"
        source_process_path = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
        source_process_pid = 4000
        destination_ip = "192.168.1.100"
        destination_port = 4444
        destination_host = "evil.example.com"
        protocol = "tcp"
        direction = "outbound"
    } | ConvertTo-Json -Compress
    
    $null = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] C2 connection detected" -ForegroundColor Green
} catch {
    Write-Host "[!] API call failed: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ATTACK CHAIN SIMULATION COMPLETE                        ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "[*] Check APEX-EDR Dashboard for:" -ForegroundColor Cyan
Write-Host "    1. Individual alerts for each stage" -ForegroundColor White
Write-Host "    2. Correlated attack chain showing technique progression" -ForegroundColor White
Write-Host "    3. Attack narrative explaining attacker intent" -ForegroundColor White
Write-Host ""
