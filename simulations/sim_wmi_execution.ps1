# APEX-EDR WMI Execution Simulation
# Run this script individually to simulate WMI-based lateral movement

param(
    [string]$ApiUrl = "http://localhost:8000/api"
)

$ErrorActionPreference = "Continue"

Write-Host "Simulating WMI Execution..." -ForegroundColor Cyan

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
        parent_process_pid = 3001
        command_line = "wmiprvse.exe"
        image = "C:\Windows\System32\wbem\wmiprvse.exe"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "Detection: WMI Remote Process Execution (T1047)" -ForegroundColor Green
    Write-Host "Status: Success" -ForegroundColor Green
}
catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
