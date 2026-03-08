"""
APEX-EDR Severity Scoring Engine
"""

from typing import Dict, Any
from storage.models import Alert
from utils.logger import setup_logger

logger = setup_logger(__name__)

class ScoringEngine:
    """Calculate dynamic severity scores"""
    
    # Tactic stage weights (later stages = higher severity)
    TACTIC_WEIGHTS = {
        "Initial Access": 1.2,
        "Execution": 1.0,
        "Persistence": 1.1,
        "Privilege Escalation": 1.3,
        "Defense Evasion": 1.2,
        "Credential Access": 1.5,
        "Discovery": 0.9,
        "Lateral Movement": 1.4,
        "Collection": 1.1,
        "Command and Control": 1.3,
        "Exfiltration": 1.6,
        "Impact": 1.7
    }
    
    def __init__(self):
        self.technique_counts: Dict[str, int] = {}
    
    def calculate_score(self, alert: Alert, context: Dict[str, Any]) -> int:
        """Calculate dynamic severity score"""
        
        base_score = alert.severity
        
        # Confidence multiplier
        confidence_multipliers = {
            "low": 0.7,
            "medium": 1.0,
            "high": 1.3
        }
        confidence_mult = confidence_multipliers.get(alert.confidence, 1.0)
        
        # Tactic stage weight
        tactic_weight = self.TACTIC_WEIGHTS.get(alert.tactic, 1.0)
        
        # Frequency penalty (repeated techniques may be benign)
        technique_count = self.technique_counts.get(alert.technique_id, 0)
        self.technique_counts[alert.technique_id] = technique_count + 1
        
        frequency_penalty = 1.0
        if technique_count > 10:
            frequency_penalty = 0.7
        elif technique_count > 5:
            frequency_penalty = 0.85
        
        # Calculate final score
        final_score = base_score * confidence_mult * tactic_weight * frequency_penalty
        
        return int(min(final_score, 1000))  # Cap at 1000