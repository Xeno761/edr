"""
APEX-EDR Rule Loader
"""

import json
from pathlib import Path
from typing import List, Dict, Any
from utils.logger import setup_logger

logger = setup_logger(__name__)

class RuleLoader:
    """Load and validate detection rules"""
    
    @staticmethod
    def load_rules_from_directory(rules_dir: str) -> List[Dict[str, Any]]:
        """Load all JSON rules from directory recursively"""
        rules = []
        rules_path = Path(rules_dir)
        
        if not rules_path.exists():
            logger.warning(f"Rules directory not found: {rules_dir}")
            return rules
        
        # Find all JSON files recursively
        for json_file in rules_path.rglob("*.json"):
            try:
                with open(json_file, 'r') as f:
                    rule = json.load(f)
                    
                    # Validate rule structure
                    if RuleLoader._validate_rule(rule):
                        rules.append(rule)
                        logger.debug(f"Loaded rule: {rule.get('rule_id')} - {rule.get('name')}")
                    else:
                        logger.warning(f"Invalid rule in {json_file}")
            
            except Exception as e:
                logger.error(f"Error loading rule from {json_file}: {e}")
        
        logger.info(f"Loaded {len(rules)} detection rules")
        return rules
    
    @staticmethod
    def _validate_rule(rule: Dict[str, Any]) -> bool:
        """Validate rule structure"""
        required_fields = [
            "rule_id", "name", "conditions", "attack_metadata",
            "severity", "explanation"
        ]
        
        for field in required_fields:
            if field not in rule:
                logger.warning(f"Rule missing required field: {field}")
                return False
        
        # Validate attack_metadata
        attack_meta = rule.get("attack_metadata", {})
        if not all(k in attack_meta for k in ["technique_id", "technique_name", "tactic"]):
            logger.warning("Rule missing ATT&CK metadata fields")
            return False
        
        # Validate severity
        severity = rule.get("severity", {})
        if "base_score" not in severity:
            logger.warning("Rule missing severity base_score")
            return False
        
        return True