#!/usr/bin/env python3
"""
APEX-EDR LSASS Access Simulation
Run this script individually to simulate LSASS credential dumping
"""

import requests
import json
import time
from datetime import datetime

def simulate_lsass_access(api_url="http://localhost:8000/api"):
    """Simulate LSASS memory access detection"""
    
    print("Simulating LSASS Credential Dumping...")
    
    # Event: Process Access (Event ID 10) - LSASS Access
    event = {
        "event_id": 10,
        "event_type": "ProcessAccess",
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S"),
        "computer": "WORKSTATION",
        "user": "WORKSTATION\\Administrator",
        "source_process": "mimikatz.exe",
        "source_process_path": "C:\\Temp\\mimikatz.exe",
        "source_process_pid": 4500,
        "target_process": "lsass.exe",
        "target_process_pid": 600,
        "target_process_path": "C:\\Windows\\System32\\lsass.exe",
        "granted_access": "0x1F0FFF",
        "call_trace": "ntdll.dll",
        "technique": "T1003.001"
    }
    
    try:
        response = requests.post(
            f"{api_url}/simulate-event",
            json=event,
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print(f"Detection: LSASS Credential Dumping (T1003.001)")
            print(f"Status: Success")
            print(f"Message: {result.get('message', 'N/A')}")
        else:
            print(f"Error: {response.status_code} - {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    simulate_lsass_access()
