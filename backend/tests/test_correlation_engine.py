"""
Unit tests for CorrelationEngine
"""

import unittest
from datetime import datetime, timedelta
from detection.correlation_engine import CorrelationEngine
from storage.models import Alert


class TestCorrelationEngine(unittest.TestCase):
    """Test attack chain correlation"""
    
    def setUp(self):
        """Initialize correlation engine"""
        self.engine = CorrelationEngine(time_window=300)
    
    def test_credential_dumping_chain(self):
        """Test credential dumping attack chain detection"""
        now = datetime.utcnow()
        
        # Create sequence of alerts
        alerts = [
            Alert(
                timestamp=(now - timedelta(seconds=30)).isoformat(),
                rule_id="APEX-005",
                rule_name="PowerShell Encoded Command",
                severity=700,
                severity_label="HIGH",
                confidence="high",
                technique_id="T1059.001",
                technique_name="PowerShell",
                tactic="Execution",
                tactic_id="TA0002",
                explanation={
                    "what": "Encoded PowerShell detected",
                    "why_dangerous": "Often used for payload delivery",
                    "attacker_goal": "Execute malicious code",
                    "false_positives": "Rare"
                },
                remediation={},
                event_id=1,
                raw_event={}
            ),
            Alert(
                timestamp=(now - timedelta(seconds=20)).isoformat(),
                rule_id="APEX-001",
                rule_name="LSASS Memory Access",
                severity=900,
                severity_label="CRITICAL",
                confidence="high",
                technique_id="T1003.001",
                technique_name="LSASS Memory",
                tactic="Credential Access",
                tactic_id="TA0006",
                explanation={
                    "what": "LSASS accessed",
                    "why_dangerous": "Credential theft",
                    "attacker_goal": "Dump credentials",
                    "false_positives": "Low"
                },
                remediation={},
                event_id=2,
                raw_event={}
            ),
            Alert(
                timestamp=(now - timedelta(seconds=10)).isoformat(),
                rule_id="APEX-002",
                rule_name="SAM Database Access",
                severity=850,
                severity_label="CRITICAL",
                confidence="high",
                technique_id="T1003.002",
                technique_name="Security Account Manager",
                tactic="Credential Access",
                tactic_id="TA0006",
                explanation={
                    "what": "SAM accessed",
                    "why_dangerous": "Offline credential extraction",
                    "attacker_goal": "Extract password hashes",
                    "false_positives": "Very low"
                },
                remediation={},
                event_id=3,
                raw_event={}
            )
        ]
        
        # Correlate
        chains = self.engine.correlate(alerts)
        
        self.assertGreater(len(chains), 0, "Should detect attack chain")
        self.assertEqual(len(chains[0].techniques), 3)
        self.assertIn("Credential Access", chains[0].tactics)
        self.assertEqual(chains[0].severity_label, "CRITICAL")
    
    def test_no_chain_single_alert(self):
        """Test single alert doesn't form chain"""
        alerts = [
            Alert(
                timestamp=datetime.utcnow().isoformat(),
                rule_id="APEX-001",
                rule_name="Test",
                severity=500,
                severity_label="MEDIUM",
                confidence="medium",
                technique_id="T1003.001",
                technique_name="Test",
                tactic="Test",
                tactic_id="TA0001",
                explanation={},
                remediation={},
                event_id=1,
                raw_event={}
            )
        ]
        
        chains = self.engine.correlate(alerts)
        
        self.assertEqual(len(chains), 0, "Single alert should not form chain")
    
    def test_time_window_expiry(self):
        """Test alerts outside time window are not correlated"""
        now = datetime.utcnow()
        
        alerts = [
            Alert(
                timestamp=(now - timedelta(seconds=400)).isoformat(),  # Outside 300s window
                rule_id="APEX-001",
                rule_name="Old Alert",
                severity=500,
                severity_label="MEDIUM",
                confidence="medium",
                technique_id="T1003.001",
                technique_name="Test",
                tactic="Test",
                tactic_id="TA0001",
                explanation={},
                remediation={},
                event_id=1,
                raw_event={}
            ),
            Alert(
                timestamp=now.isoformat(),
                rule_id="APEX-002",
                rule_name="New Alert",
                severity=500,
                severity_label="MEDIUM",
                confidence="medium",
                technique_id="T1003.002",
                technique_name="Test",
                tactic="Test",
                tactic_id="TA0001",
                explanation={},
                remediation={},
                event_id=2,
                raw_event={}
            )
        ]
        
        chains = self.engine.correlate(alerts)
        
        # Should not correlate due to time gap
        self.assertEqual(len(chains), 0, "Expired alerts should not correlate")


if __name__ == '__main__':
    unittest.main()