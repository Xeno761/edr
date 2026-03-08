"""
APEX-EDR Rule Evaluation Engine
"""

import re
from typing import List, Dict, Any
from datetime import datetime
from rules.loader import RuleLoader
from storage.models import Alert
from utils.helpers import wildcard_match, calculate_severity_label
from utils.logger import setup_logger

logger = setup_logger(__name__)

class RuleEngine:
    """Evaluate detection rules against events"""

    def __init__(self, rules_dir: str = "./rules"):
        self.rules: List[Dict[str, Any]] = []
        self.load_rules(rules_dir)

    def load_rules(self, rules_dir: str):
        """Load detection rules from directory"""
        self.rules = RuleLoader.load_rules_from_directory(rules_dir)
        logger.info(f"Rule engine loaded {len(self.rules)} rules")
        
    def evaluate_event(self, event: Dict[str, Any]) -> List[Alert]:
        """Evaluate all rules against an event"""
        if event.get("event_id") == 5:
            return []
        detections = []
        
        for rule in self.rules:
            if not rule.get("enabled", True):
                continue
            
            if self._matches_conditions(event, rule["conditions"]):
                alert = self._create_alert(event, rule)
                detections.append(alert)
                logger.info(f"Detection: {rule['rule_id']} - {rule['name']}")
        
        return detections
    
    def _matches_conditions(self, event: dict, conditions: dict) -> bool:
        """
        Check if event matches rule conditions
    
        Args:
            event: Parsed event dict
            conditions: Rule conditions dict
        
        Returns:
            True if all conditions match
        """
        # Event ID check
        if 'event_id' in conditions:
            if event.get('event_id') != conditions['event_id']:
                return False
            
        # Optional event type constraint per rule
        if "event_type" in conditions:
            if event.get("event_type") != conditions["event_type"]:
                return False
        
        # Process name match (case-insensitive; collector lowercases process_name)
        # Supports single string or list of strings (OR logic)
        if "process_name" in conditions:
            process_name = event.get("process_name", "").lower()
            cond_pname = conditions["process_name"]
            
            # Handle list of process names (OR logic)
            if isinstance(cond_pname, list):
                matched = False
                for p in cond_pname:
                    if wildcard_match(process_name, p.lower()):
                        matched = True
                        break
                if not matched:
                    return False
            else:
                if not wildcard_match(process_name, cond_pname.lower()):
                    return False
        
        # Parent process name match (case-insensitive)
        # Supports single string or list of strings (OR logic)
        if "parent_process_name" in conditions:
            parent_name = event.get("parent_process_name", "").lower()
            cond_parent = conditions["parent_process_name"]
            
            # Handle list of parent process names (OR logic)
            if isinstance(cond_parent, list):
                matched = False
                for p in cond_parent:
                    if wildcard_match(parent_name, p.lower()):
                        matched = True
                        break
                if not matched:
                    return False
            else:
                if not wildcard_match(parent_name, cond_parent.lower()):
                    return False
        
        # Command line match (list of patterns, OR logic)
        # Use case-insensitive partial matching for better detection
        if "command_line" in conditions:
            cmd = event.get("command_line", "").lower()
            patterns = conditions["command_line"]
            if isinstance(patterns, str):
                patterns = [patterns]
            
            matched = False
            for p in patterns:
                p_lower = p.lower()
                # Convert wildcard pattern to regex-like matching
                # Handle patterns like "*-enc*" by checking if the pattern appears in the command
                if "*" in p_lower:
                    # Simple wildcard: replace * with .* for regex-like behavior
                    pattern_regex = p_lower.replace("*", ".*")
                    try:
                        import re
                        if re.search(pattern_regex, cmd):
                            matched = True
                            break
                    except:
                        # Fallback to simple contains check
                        pattern_simple = p_lower.replace("*", "")
                        if pattern_simple in cmd:
                            matched = True
                            break
                else:
                    # Direct substring match
                    if p_lower in cmd:
                        matched = True
                        break
            
            if not matched:
                return False
        
        # Target image (ProcessAccess) — case-insensitive
        if "target_image" in conditions:
            target = (
                event.get("target_image")
                or event.get("raw_data", {}).get("TargetImage")
                or ""
            )
            if not wildcard_match(target.lower(), conditions["target_image"].lower()):
                return False

        # Granted access (ProcessAccess)
        if "granted_access" in conditions:
            granted = (
                event.get("granted_access")
                or event.get("raw_data", {}).get("GrantedAccess")
                or ""
            ).lower()

            allowed = [a.lower() for a in conditions["granted_access"]]

            # Normalise by stripping 0x prefix and leading zeros for comparison
            granted_norm = granted.replace("0x", "").lstrip("0") or "0"
            allowed_norm = [(a.replace("0x", "").lstrip("0") or "0") for a in allowed]

            if granted_norm not in allowed_norm:
                return False

        # Target object (for Registry events) — check both raw_data and top-level field
        if "target_object" in conditions:
            target_obj = (
                event.get("target_object")
                or event.get("raw_data", {}).get("TargetObject")
                or ""
            )
            patterns = conditions["target_object"]
            if isinstance(patterns, str):
                patterns = [patterns]
            
            if not any(wildcard_match(target_obj, p) for p in patterns):
                return False
        
        # Exclusions - only apply if explicitly defined and non-empty
        if "exclude_processes" in conditions and conditions["exclude_processes"]:
            exclude_patterns = conditions["exclude_processes"]
            
            # Collect candidate paths to check against exclusions
            raw = event.get("raw_data", {})
            candidate_paths = []
            
            # For ProcessAccess (Event ID 10), the attacker is SourceImage
            # For ProcessCreate (Event ID 1), the process is Image
            # For CreateRemoteThread (Event ID 8), the attacker is SourceImage
            for key in ("Image", "SourceImage", "ParentImage"):
                val = raw.get(key, "")
                if val:
                    candidate_paths.append(val.lower())
            
            # Also check the normalised image_path stored by the collector
            img_path = event.get("image_path", "")
            if img_path:
                candidate_paths.append(img_path.lower())
            
            # Also check parent_image_path
            parent_img_path = event.get("parent_image_path", "")
            if parent_img_path:
                candidate_paths.append(parent_img_path.lower())
            
            # Also check source_image_path (for Event ID 8 and 10)
            source_img_path = event.get("source_image_path", "")
            if source_img_path:
                candidate_paths.append(source_img_path.lower())
            
            # Deduplicate
            candidate_paths = list(set(candidate_paths))
            
            for exclude_pattern in exclude_patterns:
                ep_lower = exclude_pattern.lower()
                for path in candidate_paths:
                    if wildcard_match(path, ep_lower):
                        return False

        
        return True
    
    def _create_alert(self, event: Dict[str, Any], rule: Dict[str, Any]) -> Alert:
        """Create alert from event and rule"""
        
        severity = rule["severity"]["base_score"]
        severity_label = calculate_severity_label(severity)
        
        alert = Alert(
            timestamp=event.get("timestamp", datetime.utcnow().isoformat()),
            rule_id=rule["rule_id"],
            rule_name=rule["name"],
            severity=severity,
            severity_label=severity_label,
            confidence=rule["severity"].get("confidence", "medium"),
            technique_id=rule["attack_metadata"]["technique_id"],
            technique_name=rule["attack_metadata"]["technique_name"],
            tactic=rule["attack_metadata"]["tactic"],
            tactic_id=rule["attack_metadata"].get("tactic_id", ""),
            explanation=rule["explanation"],
            remediation=rule.get("remediation", {}),
            event_id=event.get("event_id"),
            raw_event=event
        )
        
        return alert