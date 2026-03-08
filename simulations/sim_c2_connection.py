#!/usr/bin/env python3
"""
APEX-EDR C2 Connection Simulation
Run this script individually to simulate C2 beaconing
"""

import requests
import json
import time
from datetime import datetime

def simulate_c2_connection(api_url="http://localhost:8000/api"):
    """Simulate C2 connection detection"""
    
    print("Simulating C2 Connection (Adversary Infrastructure)...")
    
    # Event: Network Connection (Event ID 3) - C2 Beacon
    event = {
        "event_id": 3,
        "event_type": "NetworkConnection",
        "timestamp": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%S"),
        "computer": "WORKSTATION",
        "user": "WORKSTATION\\Administrator",
        "source_process": "powershell.exe",
        "source_process_path": "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
        "source_process_pid": 4000,
        "destination_ip": "192.168.1.100",
        "destination_port": 4444,
        "destination_host": "evil.example.com",
        "protocol": "tcp",
        "direction": "outbound",
        "c2_beacon": True,
        "technique": "T1071.001"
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
            print(f"Detection: C2 Connection - Application Layer Protocol (T1071.001)")
            print(f"Status: Success")
            print(f"Message: {result.get('message', 'N/A')}")
        else:
            print(f"Error: {response.status_code} - {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    simulate_c2_connection()
