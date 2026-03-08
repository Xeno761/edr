"""
Unit tests for DatabaseManager
"""

import unittest
import os
from storage.database import DatabaseManager
from storage.models import Event, Alert


class TestDatabaseManager(unittest.TestCase):
    """Test database operations"""
    
    def setUp(self):
        """Create test database"""
        self.db_path = "test_apex.db"
        self.db = DatabaseManager(self.db_path)
    
    def tearDown(self):
        """Clean up test database"""
        self.db.close()
        if os.path.exists(self.db_path):
            os.remove(self.db_path)
    
    def test_save_and_retrieve_event(self):
        """Test event save and retrieval"""
        event = Event(
            timestamp="2026-02-16T07:00:00Z",
            event_id=1,
            event_type="ProcessCreate",
            computer="TEST-PC",
            process_name="test.exe",
            command_line="test.exe arg1",
            raw_data={"field": "value"}
        )
        
        event_id = self.db.save_event(event)
        
        self.assertGreater(event_id, 0)
        
        # Retrieve
        events = self.db.get_recent_events(limit=10)
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]['process_name'], "test.exe")
    
    def test_save_and_retrieve_alert(self):
        """Test alert save and retrieval"""
        alert = Alert(
            timestamp="2026-02-16T07:00:00Z",
            rule_id="TEST-001",
            rule_name="Test Rule",
            severity=700,
            severity_label="HIGH",
            confidence="high",
            technique_id="T1003.001",
            technique_name="Test Technique",
            tactic="Test Tactic",
            tactic_id="TA0001",
            explanation={
                "what": "Test",
                "why_dangerous": "Test",
                "attacker_goal": "Test",
                "false_positives": "Test"
            },
            remediation={},
            event_id=1,
            raw_event={}
        )
        
        alert_id = self.db.save_alert(alert)
        
        self.assertGreater(alert_id, 0)
        
        # Retrieve
        alerts = self.db.get_recent_alerts(limit=10)
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]['rule_id'], "TEST-001")
    
    def test_attack_matrix_data(self):
        """Test ATT&CK matrix data retrieval"""
        # Save test alert
        alert = Alert(
            timestamp="2026-02-16T07:00:00Z",
            rule_id="TEST-001",
            rule_name="Test",
            severity=500,
            severity_label="MEDIUM",
            confidence="medium",
            technique_id="T1003.001",
            technique_name="LSASS Memory",
            tactic="Credential Access",
            tactic_id="TA0006",
            explanation={},
            remediation={},
            event_id=1,
            raw_event={}
        )
        
        self.db.save_alert(alert)
        
        # Get matrix
        matrix, tactics = self.db.get_attack_matrix()
        
        self.assertIn("Credential Access", tactics)
        self.assertGreater(len(matrix["Credential Access"]), 0)


if __name__ == '__main__':
    unittest.main()