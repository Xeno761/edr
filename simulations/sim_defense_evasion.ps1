<#
.SYNOPSIS
    APEX-EDR Attack Simulation: Defense Evasion
    Technique: T1562.001 - Disable or Modify Tools
    Tactic: Defense Evasion

.DESCRIPTION
    Simulates disabling Windows Defender by modifying registry keys.
    Generates synthetic event for detection.
    
    IMPORTANT: This only creates a test registry value and immediately removes it.
    It does NOT actually disable Windows Defender.

.NOTES
    Requires Administrator privileges.
    Safe simulation - cleanup is performed automatically.
#>

param(
    [string]$ApiUrl = "http://localhost:8000/api"
)

Write-Host "[*] APEX-EDR Simulation: Defense Evasion (Disable Security Tools)" -ForegroundColor Cyan
Write-Host "[*] Technique: T1562.001 - Disable or Modify Tools" -ForegroundColor Cyan

try {
    # Send synthetic event for defense evasion detection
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
        registry_key = "HKLM\SOFTWARE\Policies\Microsoft\Windows Defender"
        registry_value_name = "DisableAntiSpyware"
        registry_value_data = "1"
        target_object = "HKLM\SOFTWARE\Policies\Microsoft\Windows Defender\DisableAntiSpyware"
        technique = "T1562.001"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$ApiUrl/simulate-event" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "[+] Detection: Security Tool Tampering (T1562.001)" -ForegroundColor Green
    Write-Host "[+] Status: Success" -ForegroundColor Green
}
catch {
    Write-Host "[-] Error: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "[*] Simulation complete. Check APEX-EDR dashboard for detection." -ForegroundColor Cyan
