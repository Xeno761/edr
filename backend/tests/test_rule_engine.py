"""
Unit tests for RuleEngine
"""

import unittest
from detection.rule_engine import RuleEngine
from storage.models import Alert
import os


class TestRuleEngine(unittest.TestCase):
    """Test rule matching logic"""
    
    def setUp(self):
        base_dir = os.path.dirname(__file__)
        rules_dir = os.path.join(base_dir, "..", "rules")
        self.engine = RuleEngine(rules_dir=rules_dir)
    
    def test_lsass_access_detection(self):
        """Test LSASS access rule triggers correctly"""
        event = {
            "event_id": 10,
            "event_type": "ProcessAccess",
            "timestamp": "2026-02-16T07:00:00Z",
            "computer": "TEST-PC",
            "process_name": "mimikatz.exe",
            "image_path": "C:\\Temp\\mimikatz.exe",
            "target_image": "C:\\Windows\\System32\\lsass.exe",
            "granted_access": "0x1010",
            "raw_data": {
                "EventID": 10,
                "SourceImage": "C:\\Temp\\mimikatz.exe",
                "Image": "C:\\Temp\\mimikatz.exe",
                "TargetImage": "C:\\Windows\\System32\\lsass.exe",
                "GrantedAccess": "0x1010"
            }
        }
        
        
        alerts = self.engine.evaluate_event(event)
        
        self.assertGreater(len(alerts), 0, "Should detect LSASS access")
        self.assertEqual(alerts[0].rule_id, "APEX-001")
        self.assertEqual(alerts[0].technique_id, "T1003.001")
    
    def test_powershell_encoded_command(self):
        """Test PowerShell encoded command detection"""
        event = {
            'event_id': 1,
            'event_type': 'ProcessCreate',
            'timestamp': '2026-02-16T07:00:00Z',
            'computer': 'TEST-PC',
            'process_name': 'powershell.exe',
            'command_line': 'powershell.exe -EncodedCommand SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA',
            'raw_data': {}
        }
        
        alerts = self.engine.evaluate_event(event)
        
        self.assertGreater(len(alerts), 0, "Should detect encoded PowerShell")
        self.assertIn("T1059.001", alerts[0].technique_id)
    
    def test_exclusion_filter(self):
        """Test specific benign processes are excluded"""
        event = {
            'event_id': 10,
            'event_type': 'ProcessAccess',
            'timestamp': '2026-02-16T07:00:00Z',
            'computer': 'TEST-PC',
            'process_name': 'svchost.exe',
            'image_path': 'C:\\Windows\\System32\\svchost.exe',
            'target_image': 'C:\\Windows\\System32\\lsass.exe',
            'granted_access': '0x1010',
            'raw_data': {
                'Image': 'C:\\Windows\\System32\\svchost.exe',
                'TargetImage': 'C:\\Windows\\System32\\lsass.exe',
                'GrantedAccess': '0x1010'
            }
        }
        
        alerts = self.engine.evaluate_event(event)
        
        # svchost.exe should be excluded when accessing lsass
        self.assertEqual(len(alerts), 0, "Should exclude svchost.exe accessing lsass")
    
    def test_no_false_positive(self):
        """Test normal event doesn't trigger alert"""
        event = {
            'event_id': 1,
            'event_type': 'ProcessCreate',
            'timestamp': '2026-02-16T07:00:00Z',
            'computer': 'TEST-PC',
            'process_name': 'notepad.exe',
            'command_line': 'notepad.exe test.txt',
            'raw_data': {}
        }
        
        alerts = self.engine.evaluate_event(event)
        
        self.assertEqual(len(alerts), 0, "Normal process should not alert")


if __name__ == '__main__':
    unittest.main()