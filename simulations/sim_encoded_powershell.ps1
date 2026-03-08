# APEX-EDR Encoded PowerShell Execution Simulation
# Run this script individually to simulate encoded PowerShell command execution

param(
    [string]$ApiUrl = "http://localhost:8000/api"
)

$ErrorActionPreference = "Continue"

Write-Host "Simulating Encoded PowerShell Execution..." -ForegroundColor Cyan

try {
    $cmd = 'Write-Host "Encoded PowerShell Test" -ForegroundColor Green'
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

    $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "Detection: Encoded PowerShell Command (T1059.001)" -ForegroundColor Green
    Write-Host "Status: Success" -ForegroundColor Green
}
catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
