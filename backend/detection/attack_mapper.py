"""
APEX-EDR ATT&CK Technique Mapper
"""

from typing import Dict, Any
from utils.logger import setup_logger

logger = setup_logger(__name__)

class AttackMapper:
    """Enrich alerts with ATT&CK context"""
    
    def enrich(self, detection: Dict[str, Any]) -> Dict[str, Any]:
        """Add ATT&CK context to detection"""
        
        technique_id = detection.get("technique_id", "")
        
        # ATT&CK metadata (would be expanded with full database)
        attack_context = {
            "technique_url": f"https://attack.mitre.org/techniques/{technique_id.replace('.', '/')}",
            "detection_sources": ["Process monitoring", "Process command-line parameters", "API monitoring"],
            "platforms": ["Windows"],
            "data_sources": ["Process: Process Creation", "Process: Process Access", "Windows Registry: Windows Registry Key Modification"],
            "mitigations": self._get_mitigations(technique_id)
        }
        
        return attack_context
    
    def _get_mitigations(self, technique_id: str) -> list:
        """Get mitigation recommendations for technique"""
        
        # Simplified mitigation mapping
        mitigations = {
            "T1003": ["Credential Access Protection", "Privileged Account Management", "User Account Management"],
            "T1055": ["Behavior Prevention on Endpoint", "Privileged Account Management"],
            "T1059": ["Execution Prevention", "Restrict Web-Based Content"],
            "T1547": ["Boot Integrity", "Restrict Registry Permissions"],
            "T1047": ["Privileged Account Management", "Disable or Remove Feature"]
        }
        
        # Match by prefix (T1003 matches T1003.001)
        for key, value in mitigations.items():
            if technique_id.startswith(key):
                return value
        
        return ["General security hardening recommended"]