"""
APEX-EDR Attack Narrative Generator
"""

from typing import List
from datetime import datetime
from dateutil import parser
from storage.models import Alert
from narrative.templates import NarrativeTemplates
from utils.logger import setup_logger

logger = setup_logger(__name__)

class NarrativeGenerator:
    """Generate human-readable attack narratives"""
    
    def generate(self, alerts: List[Alert]) -> str:
        """Generate narrative from correlated alerts"""
        
        if not alerts:
            return "No activity detected."
        
        # Sort alerts by timestamp
        sorted_alerts = sorted(alerts, key=lambda a: a.timestamp)
        
        # Build narrative components
        narrative_parts = []
        
        # Opening with timestamp
        first_time = self._format_time(sorted_alerts[0].timestamp)
        narrative_parts.append(f"At {first_time}, an attacker")
        
        # Process each tactic in sequence
        tactics_covered = []
        techniques_used = []
        
        for alert in sorted_alerts:
            tactic = alert.tactic
            technique_id = alert.technique_id
            
            if tactic not in tactics_covered:
                # Add tactic phrase
                phrase = NarrativeTemplates.get_tactic_phrase(tactic)
                detail = NarrativeTemplates.get_technique_detail(technique_id)
                
                narrative_parts.append(f"{phrase} {detail}")
                
                tactics_covered.append(tactic)
                techniques_used.append(technique_id)
        
        # Join with appropriate connectors
        if len(narrative_parts) == 2:
            narrative = f"{narrative_parts[0]} {narrative_parts[1]}."
        elif len(narrative_parts) > 2:
            base = narrative_parts[0]
            middle = ", then ".join(narrative_parts[1:-1])
            end = narrative_parts[-1]
            narrative = f"{base} {middle}, and finally {end}."
        else:
            narrative = f"{narrative_parts[0]} performed suspicious activity."
        
        # Add attack assessment
        severity_label = sorted_alerts[-1].severity_label
        assessment = NarrativeTemplates.get_threat_assessment(severity_label)
        
        # Add technique count
        technique_summary = f"This attack chain involved {len(techniques_used)} MITRE ATT&CK techniques across {len(tactics_covered)} tactics."
        
        # Combine all parts
        full_narrative = f"{narrative} {technique_summary} {assessment}"
        
        return full_narrative
    
    def _format_time(self, timestamp_str: str) -> str:
        """Format timestamp for narrative"""
        try:
            dt = parser.parse(timestamp_str)
            return dt.strftime("%Y-%m-%d %H:%M:%S")
        except:
            return timestamp_str