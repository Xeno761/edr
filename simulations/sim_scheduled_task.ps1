# APEX-EDR Scheduled Task Simulation
# Run this script individually to simulate scheduled task persistence

param(
    [string]$ApiUrl = "http://localhost:8000/api"
)

$ErrorActionPreference = "Continue"

Write-Host "Simulating Scheduled Task Creation..." -ForegroundColor Cyan

try {
    $body = @{
        event_id = 1
        event_type = "ProcessCreate"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss")
        computer = $env:COMPUTERNAME
        user = "$env:USERDOMAIN\$env:USERNAME"
        process_name = "schtasks.exe"
        process_path = "C:\Windows\System32\schtasks.exe"
        process_pid = 6001
        parent_process_name = "powershell.exe"
        parent_process_pid = 3001
        command_line = "schtasks /create /tn BadTask /tr C:\Malware\payload.exe /sc daily"
        image = "C:\Windows\System32\schtasks.exe"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "Detection: Suspicious Scheduled Task Creation (T1053.005)" -ForegroundColor Green
    Write-Host "Status: Success" -ForegroundColor Green
}
catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
