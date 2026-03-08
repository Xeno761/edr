"""
APEX-EDR Narrative Templates
"""

from typing import List, Dict

class NarrativeTemplates:
    """Attack narrative generation templates"""
    
    # Tactic-specific phrases
    TACTIC_PHRASES = {
        "Initial Access": "gained initial access to the system",
        "Execution": "executed malicious code",
        "Persistence": "established persistence mechanisms",
        "Privilege Escalation": "escalated privileges",
        "Defense Evasion": "attempted to evade defenses",
        "Credential Access": "accessed stored credentials",
        "Discovery": "performed system reconnaissance",
        "Lateral Movement": "moved laterally within the network",
        "Collection": "collected sensitive data",
        "Command and Control": "established command and control communication",
        "Exfiltration": "exfiltrated data from the system",
        "Impact": "impacted system availability or integrity"
    }
    
    # Technique-specific details
    TECHNIQUE_DETAILS = {
        "T1003.001": "by dumping LSASS memory to extract credentials",
        "T1003.002": "by accessing the SAM registry hive",
        "T1055": "by injecting code into legitimate processes",
        "T1059.001": "using encoded PowerShell commands",
        "T1047": "via Windows Management Instrumentation (WMI)",
        "T1547.001": "through registry Run key modifications",
        "T1053.005": "by creating scheduled tasks",
        "T1562.001": "by disabling security tools",
        "T1071": "using common protocols to blend with normal traffic"
    }
    
    # Threat level assessments
    THREAT_ASSESSMENTS = {
        "CRITICAL": "This represents an active, sophisticated attack requiring immediate response.",
        "HIGH": "This indicates a serious threat that demands urgent investigation.",
        "MEDIUM": "This suggests suspicious activity that warrants further analysis.",
        "LOW": "This shows potentially anomalous behavior requiring monitoring."
    }
    
    @staticmethod
    def get_tactic_phrase(tactic: str) -> str:
        """Get narrative phrase for tactic"""
        return NarrativeTemplates.TACTIC_PHRASES.get(tactic, f"performed {tactic}")
    
    @staticmethod
    def get_technique_detail(technique_id: str) -> str:
        """Get detail phrase for technique"""
        # Try exact match first
        if technique_id in NarrativeTemplates.TECHNIQUE_DETAILS:
            return NarrativeTemplates.TECHNIQUE_DETAILS[technique_id]
        
        # Try prefix match (T1003.001 -> T1003)
        base_technique = technique_id.split('.')[0]
        return NarrativeTemplates.TECHNIQUE_DETAILS.get(base_technique, "using advanced techniques")
    
    @staticmethod
    def get_threat_assessment(severity_label: str) -> str:
        """Get threat assessment phrase"""
        return NarrativeTemplates.THREAT_ASSESSMENTS.get(severity_label, "This activity requires evaluation.")