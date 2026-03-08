"""
APEX-EDR Helper Utilities
"""

import re
from datetime import datetime, timezone
from typing import Any, Dict

def normalize_timestamp(timestamp_str: str) -> str:
    """Normalize timestamp to ISO format"""
    try:
        # Try parsing common formats
        for fmt in ["%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%d %H:%M:%S"]:
            try:
                dt = datetime.strptime(timestamp_str, fmt)
                return dt.replace(tzinfo=timezone.utc).isoformat()
            except ValueError:
                continue
        
        # If all fail, return current time
        return datetime.now(timezone.utc).isoformat()
    except:
        return datetime.now(timezone.utc).isoformat()

def wildcard_match(text: str, pattern: str) -> bool:
    if not text or not pattern:
        return False

    # Escape regex metacharacters, then re-add wildcard logic
    pattern = re.escape(pattern)
    pattern = pattern.replace(r"\*", ".*").replace(r"\?", ".")

    try:
        return re.match(f"^{pattern}$", text, re.IGNORECASE) is not None
    except re.error:
        return False

def extract_process_name(path: str) -> str:
    """Extract process name from full path"""
    if not path:
        return ""
    
    # Handle Windows paths
    if "\\" in path:
        return path.split("\\")[-1]
    
    return path

def sanitize_command_line(cmd: str, max_length: int = 1000) -> str:
    """Sanitize and truncate command line."""
    if not cmd:
        return ""

    # Remove null bytes correctly
    cmd = cmd.replace("", "")

    # Optionally trim whitespace noise
    cmd = cmd.strip()

    if len(cmd) > max_length:
        cmd = cmd[:max_length] + "..."

    return cmd

def calculate_severity_label(score: int) -> str:
    """Convert numeric severity to label based on MITRE ATT&CK impact assessment"""
    # Severity thresholds based on real cyber threat impact:
    # CRITICAL: Active C2, Exfiltration, Impact (ransomware, destruction)
    # HIGH: Credential Access, Privilege Escalation, Lateral Movement
    # MEDIUM: Persistence, Defense Evasion, Execution
    # LOW: Discovery, Collection, Initial Access
    # INFO: Low confidence, informational
    if score >= 900:
        return "CRITICAL"
    elif score >= 700:
        return "HIGH"
    elif score >= 500:
        return "MEDIUM"
    elif score >= 300:
        return "LOW"
    else:
        return "INFO"

def get_tactic_color(tactic: str) -> str:
    """Get color code for MITRE tactic"""
    colors = {
        "Initial Access": "#FF6B6B",
        "Execution": "#4ECDC4",
        "Persistence": "#45B7D1",
        "Privilege Escalation": "#FFA07A",
        "Defense Evasion": "#98D8C8",
        "Credential Access": "#F7DC6F",
        "Discovery": "#BB8FCE",
        "Lateral Movement": "#85C1E2",
        "Collection": "#F8B739",
        "Command and Control": "#52B788",
        "Exfiltration": "#E63946",
        "Impact": "#D62828"
    }
    return colors.get(tactic, "#6C757D")