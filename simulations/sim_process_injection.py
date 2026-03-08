#!/usr/bin/env python3
"""
APEX-EDR Process Injection Simulation
Run this script individually to simulate process injection (DLL injection)
"""

import requests
import json
import time
from datetime import datetime

def simulate_process_injection(api_url="http://localhost:8000/api"):
    """Simulate process injection detection"""
    
    print("Simulating Process Injection (DLL Injection)...")
    
    # Event: CreateRemoteThread (Event ID 8) - DLL Injection
    event = {
        "event_id": 8,
        "event_type": "CreateRemoteThread",
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S"),
        "computer": "WORKSTATION",
        "user": "WORKSTATION\\Administrator",
        "source_process": "malware.exe",
        "source_process_path": "C:\\Temp\\malware.exe",
        "source_process_pid": 4500,
        "target_process": "explorer.exe",
        "target_process_pid": 3200,
        "target_process_path": "C:\\Windows\\explorer.exe",
        "thread_id": 5500,
        "start_address": "0x00007FF6E1234000",
        "injection_type": "dll_injection",
        "technique": "T1055.001"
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
            print(f"Detection: Process Injection - DLL Injection (T1055.001)")
            print(f"Status: Success")
            print(f"Message: {result.get('message', 'N/A')}")
        else:
            print(f"Error: {response.status_code} - {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    simulate_process_injection()
