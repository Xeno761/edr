#!/usr/bin/env python3
"""
APEX-EDR Registry Persistence Simulation
Run this script individually to simulate registry Run key persistence
"""

import requests
import json
from datetime import datetime

def simulate_registry_persistence(api_url="http://localhost:8000/api"):
    """Simulate registry persistence detection"""
    
    print("Simulating Registry Persistence (Run Key)...")
    
    # Event: Registry Event (Event ID 13) - Registry Run Key
    event = {
        "event_id": 13,
        "event_type": "RegistryEvent",
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S"),
        "computer": "WORKSTATION",
        "user": "WORKSTATION\\Administrator",
        "process_name": "reg.exe",
        "process_path": "C:\\Windows\\System32\\reg.exe",
        "process_pid": 5000,
        "parent_process_name": "powershell.exe",
        "parent_process_pid": 4000,
        "registry_key": "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
        "registry_value_name": "UpdateManager",
        "registry_value_data": "C:\\Temp\\malware.exe",
        "target_object": "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\UpdateManager",
        "technique": "T1547.001"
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
            print(f"Detection: Registry Run Key Persistence (T1547.001)")
            print(f"Status: Success")
            print(f"Message: {result.get('message', 'N/A')}")
        else:
            print(f"Error: {response.status_code} - {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    simulate_registry_persistence()
