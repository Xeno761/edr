"""
Correlation engine: builds attack chains from individual alerts
Implements incremental correlation - extends existing chains instead of creating duplicates
"""

from typing import List, Optional, Dict
from datetime import datetime, timedelta, timezone

from storage.models import Alert, AttackChain
from narrative.generator import NarrativeGenerator
import logging
from utils.helpers import calculate_severity_label

logger = logging.getLogger("apex-edr.correlation")


def _parse_ts(ts: str) -> datetime:
    """Parse ISO timestamps — always returns timezone-aware UTC datetime."""
    if not ts:
        return datetime.now(timezone.utc)
    # Normalise 'Z' suffix to '+00:00' so fromisoformat works on Python 3.10
    ts_norm = ts.rstrip("Z")
    if ts_norm != ts:
        ts_norm += "+00:00"
    try:
        dt = datetime.fromisoformat(ts_norm)
        # If still naive (no tz info), treat as UTC
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return datetime.now(timezone.utc)


# ATT&CK tactic ordering for proper progression
TACTIC_ORDER = {
    "Initial Access": 1,
    "Execution": 2,
    "Persistence": 3,
    "Privilege Escalation": 4,
    "Defense Evasion": 5,
    "Credential Access": 6,
    "Discovery": 7,
    "Lateral Movement": 8,
    "Collection": 9,
    "Command and Control": 10,
    "Exfiltration": 11,
    "Impact": 12
}


class CorrelationEngine:
    """
    Correlates alerts into higher-level attack chains based on
    technique sequences and time windows.
    
    Implements INCREMENTAL CORRELATION:
    - Finds existing active chains and extends them
    - Only creates new chain if no active chain exists
    - Avoids duplicate chains from same attack
    """

    def __init__(self, time_window: int = 600):
        """
        Args:
            time_window: sliding window in seconds for correlation (default 10 minutes)
        """
        self.time_window = time_window
        self.alert_history: List[Alert] = []
        self.narrative_gen = NarrativeGenerator()
        
        # Active chains being built - keyed by computer name
        # This maintains ONE chain per host instead of creating duplicates
        self.active_chains: Dict[str, AttackChain] = {}
        
        # Track saved chain state - maps computer -> (technique_count, last_saved_time)
        self._saved_chain_state: Dict[str, tuple] = {}

        # Known attack patterns (by technique IDs).
        # A chain fires when ALL techniques in a pattern are seen within the time window.
        self.attack_patterns: List[List[str]] = [
            # Full credential-dumping chain
            ["T1059.001", "T1003.001", "T1003.002"],
            # LSASS + SAM (two-step credential dump)
            ["T1003.001", "T1003.002"],
            # WMI execution + process injection
            ["T1047", "T1055"],
            # Execution + Persistence (PowerShell → registry)
            ["T1059.001", "T1547.001"],
            # Execution + Credential Access
            ["T1059.001", "T1003.001"],
            # Defense evasion (disable AV) + execution
            ["T1562.001", "T1059.001"],
            # Persistence + Credential Access
            ["T1547.001", "T1003.001"],
            # Scheduled task + execution
            ["T1053.005", "T1059.001"],
            # WMI + Credential Access
            ["T1047", "T1003.001"],
            # Full kill chain: Execution → Credential Access → Persistence
            ["T1059.001", "T1003.001", "T1547.001"],
            # Full kill chain: Execution → Defense Evasion → Credential Access → Persistence
            ["T1059.001", "T1562.001", "T1003.001", "T1547.001"],
            # Kill chain with C2
            ["T1059.001", "T1003.001", "T1071.001"],
            # Kill chain with scheduled task persistence
            ["T1059.001", "T1547.001", "T1053.005"],
            # Defense evasion + credential access + lateral movement
            ["T1562.001", "T1003.001", "T1550.002"],
            # Discovery + credential access
            ["T1033", "T1003.001"],
            # Full APT chain: Discovery → Credential Access → Lateral Movement → C2
            ["T1033", "T1003.001", "T1550.002", "T1071.001"],
            # Execution + C2
            ["T1059.001", "T1071.001"],
            # Process injection + C2
            ["T1055", "T1071.001"],
            # Persistence + C2
            ["T1547.001", "T1071.001"],
            # Scheduled task + C2
            ["T1053.005", "T1071.001"],
            # Defense evasion + persistence
            ["T1562.001", "T1547.001"],
            # WMI + persistence
            ["T1047", "T1547.001"],
            # === RANSOMWARE PATTERNS ===
            # Ransomware Stage 1: Execution → Discovery
            ["T1059.001", "T1033"],
            # Ransomware Stage 2: Execution → WMI
            ["T1059.001", "T1047"],
            # Ransomware Stage 3: Execution → WMI → Persistence
            ["T1059.001", "T1047", "T1547.001"],
            # Ransomware Stage 4: Execution → Persistence → C2
            ["T1059.001", "T1547.001", "T1071.001"],
            # Ransomware Stage 5: Execution → Credential Access → C2
            ["T1059.001", "T1003.001", "T1071.001"],
            # Full Ransomware Chain: Execution → Discovery → WMI → Persistence → C2
            ["T1059.001", "T1033", "T1047", "T1547.001", "T1071.001"],
            # Full Ransomware Chain: Execution → WMI → Credential Access → C2
            ["T1059.001", "T1047", "T1003.001", "T1071.001"],
            # Full Ransomware Chain: Execution → Defense Evasion → Persistence → C2
            ["T1059.001", "T1055", "T1547.001", "T1071.001"],
            # Execution → Discovery → Lateral Movement → Persistence
            ["T1059.001", "T1033", "T1047", "T1547.001"],
            # 5-stage chain: Execution → Discovery → WMI → Credential Access → C2
            ["T1059.001", "T1033", "T1047", "T1003.001", "T1071.001"],
            # 6-stage chain: Execution → Discovery → WMI → Persistence → Credential Access → C2
            ["T1059.001", "T1033", "T1047", "T1547.001", "T1003.001", "T1071.001"],
            # Ultimate ransomware chain: all stages
            ["T1059.001", "T1033", "T1047", "T1053.005", "T1055", "T1547.001", "T1003.001", "T1071.001"],
        ]

    def correlate(self, new_alerts: List[Alert]) -> List[AttackChain]:
        """
        Add new alerts, prune history, and return any new chains.
        Uses INCREMENTAL CORRELATION - extends existing chains instead of creating duplicates.
        """
        now = datetime.now(timezone.utc)
        
        # Prune old alerts outside time window
        cutoff = now - timedelta(seconds=self.time_window)
        self.alert_history = [
            a for a in self.alert_history if _parse_ts(a.timestamp) >= cutoff
        ]
        
        # Prune old active chains (mark as completed if no recent activity)
        self._prune_active_chains(cutoff)

        # Add new alerts to history
        for a in new_alerts:
            self.alert_history.append(a)

        # Use incremental correlation
        return self._incremental_correlate(new_alerts)

    def _prune_active_chains(self, cutoff: datetime) -> None:
        """Remove chains that haven't been updated within the time window."""
        to_remove = []
        for computer, chain in self.active_chains.items():
            chain_end = _parse_ts(chain.end_time)
            if chain_end < cutoff:
                to_remove.append(computer)
        
        for computer in to_remove:
            del self.active_chains[computer]

    def _incremental_correlate(self, new_alerts: List[Alert]) -> List[AttackChain]:
        """
        INCREMENTAL CORRELATION: Extend existing chains instead of creating duplicates.
        
        For each new alert:
        1. Find if there's an active chain for this computer
        2. If yes, extend it with new technique
        3. If no, create new chain
        4. Only return chains with NEW techniques (not previously saved)
        """
        new_chains = []
        
        for alert in new_alerts:
            computer = getattr(alert, 'computer', 'UNKNOWN') or 'UNKNOWN'
            
            # Check if there's an active chain for this computer
            if computer in self.active_chains:
                # Extend existing chain
                chain = self._extend_chain(self.active_chains[computer], alert)
                
                # Check if this is a new technique (not in previously saved state)
                prev_saved = self._saved_chain_state.get(computer, (0, None))
                prev_count = prev_saved[0]
                
                if len(chain.techniques) > prev_count:
                    # New technique added - this chain should be saved
                    self.active_chains[computer] = chain
                    self._saved_chain_state[computer] = (len(chain.techniques), datetime.now(timezone.utc))
                    new_chains.append(chain)
                    logger.info(f"[CORRELATION] Extended chain for {computer}: {chain.techniques}")
                else:
                    # No new technique - update in memory but don't return for saving
                    self.active_chains[computer] = chain
                    logger.info(f"[CORRELATION] Chain updated (no new tech) for {computer}: {chain.techniques}")
            else:
                # Create new chain
                chain = self._create_attack_chain([alert])
                self.active_chains[computer] = chain
                # First chain is always new
                self._saved_chain_state[computer] = (len(chain.techniques), datetime.now(timezone.utc))
                new_chains.append(chain)
                logger.info(f"[CORRELATION] New chain for {computer}: {chain.techniques}")
        
        return new_chains

    def _extend_chain(self, existing_chain: AttackChain, new_alert: Alert) -> AttackChain:
        """
        Extend an existing chain with a new alert.
        Adds the new technique to the chain while maintaining proper ordering.
        """
        # Get existing techniques
        techniques = list(existing_chain.techniques)
        
        # Add new technique if not already present
        new_technique = new_alert.technique_id
        if new_technique not in techniques:
            techniques.append(new_technique)
        
        # Get existing alert IDs
        alert_ids = list(existing_chain.alert_ids)
        if new_alert.id is not None:
            alert_ids.append(new_alert.id)
        
        # Update time range
        start_time = existing_chain.start_time
        end_time = new_alert.timestamp
        
        # Sort tactics by ATT&CK order
        existing_tactics = set(existing_chain.tactics)
        existing_tactics.add(new_alert.tactic)
        tactics = sorted(list(existing_tactics), key=lambda t: TACTIC_ORDER.get(t, 99))
        
        # Recalculate severity
        new_severity = min(existing_chain.severity + new_alert.severity, 1000)
        
        # Update confidence based on chain length
        confidence = "high" if len(techniques) >= 4 else "medium" if len(techniques) >= 2 else "low"
        
        # Create extended chain
        extended_chain = AttackChain(
            start_time=start_time,
            end_time=end_time,
            techniques=techniques,
            tactics=tactics,
            narrative=existing_chain.narrative,  # Keep existing narrative for now
            severity=new_severity,
            severity_label=calculate_severity_label(new_severity),
            confidence=confidence,
            alert_ids=alert_ids,
            event_count=len(techniques),
        )
        
        # Generate updated narrative
        extended_chain.narrative = self._generate_chain_narrative(extended_chain)
        
        return extended_chain

    def _generate_chain_narrative(self, chain: AttackChain) -> str:
        """Generate a narrative for the chain based on its tactics in order."""
        if not chain.tactics:
            return "An attack chain was detected."
        
        # Sort tactics by ATT&CK order
        sorted_tactics = sorted(chain.tactics, key=lambda t: TACTIC_ORDER.get(t, 99))
        
        # Build narrative
        tactic_strs = []
        for i, tactic in enumerate(sorted_tactics):
            if i == 0:
                tactic_strs.append(f"initial {tactic.lower()}")
            elif i == len(sorted_tactics) - 1:
                tactic_strs.append(f"and finally {tactic.lower()}")
            else:
                tactic_strs.append(tactic.lower())
        
        if len(tactic_strs) == 1:
            narrative = f"Attack involving {tactic_strs[0]} was detected."
        else:
            narrative = "Attack progression: " + ", ".join(tactic_strs) + "."
        
        return narrative

    def _find_attack_chains(self, alerts: List[Alert]) -> List[AttackChain]:
        """
        Find attack chains from alert patterns (legacy method, kept for compatibility)
        """
        chains: List[AttackChain] = []

        if len(alerts) < 2:
            return chains

        sorted_alerts = sorted(alerts, key=lambda a: _parse_ts(a.timestamp))
        techniques = [a.technique_id for a in sorted_alerts]

        # First, try to find the longest matching pattern
        sorted_patterns = sorted(self.attack_patterns, key=len, reverse=True)
        
        matched_patterns = []
        for pattern in sorted_patterns:
            if self._matches_pattern(techniques, pattern):
                matched_patterns.append(pattern)
        
        # If we have matched patterns, use the longest one
        if matched_patterns:
            best_pattern = matched_patterns[0]
            matching_alerts = self._get_matching_alerts(sorted_alerts, best_pattern)
            if len(matching_alerts) >= 2:
                chain = self._create_attack_chain(matching_alerts)
                chains.append(chain)
            return chains

        # Fallback: Generic multi-stage chains (3+ distinct techniques)
        if len(sorted_alerts) >= 3:
            chain = self._create_attack_chain(sorted_alerts)
            chains.append(chain)

        return chains

    def _matches_pattern(self, techniques: List[str], pattern: List[str]) -> bool:
        """
        Check if technique sequence contains pattern in ORDER
        Also checks for subset match to find complete chains
        """
        tech_strs = [str(t) for t in techniques]
        
        tset = set(tech_strs)
        for p in pattern:
            if not any(t.startswith(str(p)) for t in tset):
                return False
        
        if len(tech_strs) >= len(pattern):
            return True
        
        return False

    def _get_matching_alerts(
        self, alerts: List[Alert], pattern: List[str]
    ) -> List[Alert]:
        """
        Extract alerts that match pattern techniques
        """
        result: List[Alert] = []
        remaining = list(pattern)

        for alert in alerts:
            if not remaining:
                break
            if alert.technique_id.startswith(remaining[0]):
                result.append(alert)
                remaining.pop(0)

        return result

    def _create_attack_chain(self, alerts: List[Alert]) -> AttackChain:
        """
        Build AttackChain model from a list of alerts
        """
        sorted_alerts = sorted(alerts, key=lambda a: _parse_ts(a.timestamp))

        start_time = sorted_alerts[0].timestamp
        end_time = sorted_alerts[-1].timestamp

        techniques = [a.technique_id for a in sorted_alerts]
        
        # Sort tactics by ATT&CK order for proper progression
        unsorted_tactics = list({a.tactic for a in sorted_alerts})
        tactics = sorted(unsorted_tactics, key=lambda t: TACTIC_ORDER.get(t, 99))
        
        alert_ids = [a.id for a in sorted_alerts if a.id is not None]

        # Sum severities, cap at 1000
        total_severity = sum(a.severity for a in sorted_alerts)
        if total_severity > 1000:
            total_severity = 1000

        severity_label = calculate_severity_label(total_severity)
        confidence = "high" if len(sorted_alerts) >= 4 else "medium" if len(sorted_alerts) >= 2 else "low"

        # Generate narrative with proper ordering
        chain = AttackChain(
            start_time=start_time,
            end_time=end_time,
            techniques=techniques,
            tactics=tactics,
            narrative="",  # Will be generated below
            severity=total_severity,
            severity_label=severity_label,
            confidence=confidence,
            alert_ids=alert_ids,
            event_count=len(sorted_alerts),
        )
        
        chain.narrative = self._generate_chain_narrative(chain)

        return chain
