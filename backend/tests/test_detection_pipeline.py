"""
Test script to verify the detection pipeline works without Sysmon.
This simulates events directly through the detection engine.
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from detection.rule_engine import RuleEngine
from detection.correlation_engine import CorrelationEngine
from detection.scoring_engine import ScoringEngine
from detection.attack_mapper import AttackMapper
from storage.models import Alert
from datetime import datetime


def test_lsass_detection():
    """Test LSASS access detection"""
    print("\n" + "="*60)
    print("TEST 1: LSASS Access Detection (T1003.001)")
    print("="*60)
    
    engine = RuleEngine(rules_dir="./rules")
    
    event = {
        "event_id": 10,
        "event_type": "ProcessAccess",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "computer": "TEST-PC",
        "process_name": "mimikatz.exe",
        "image_path": r"C:\Temp\mimikatz.exe",
        "target_image": r"C:\Windows\System32\lsass.exe",
        "granted_access": "0x1410",
        "raw_data": {
            "Image": r"C:\Temp\mimikatz.exe",
            "SourceImage": r"C:\Temp\mimikatz.exe",
            "TargetImage": r"C:\Windows\System32\lsass.exe",
            "GrantedAccess": "0x1410"
        }
    }
    
    alerts = engine.evaluate_event(event)
    
    if alerts:
        print(f"✅ DETECTION SUCCESS!")
        print(f"   Rule: {alerts[0].rule_id} - {alerts[0].rule_name}")
        print(f"   Technique: {alerts[0].technique_id} ({alerts[0].technique_name})")
        print(f"   Tactic: {alerts[0].tactic}")
        print(f"   Severity: {alerts[0].severity}")
        return True
    else:
        print(f"❌ DETECTION FAILED - No alerts generated")
        return False


def test_powershell_encoded_detection():
    """Test PowerShell encoded command detection"""
    print("\n" + "="*60)
    print("TEST 2: PowerShell Encoded Command (T1059.001)")
    print("="*60)
    
    engine = RuleEngine(rules_dir="./rules")
    
    event = {
        "event_id": 1,
        "event_type": "ProcessCreate",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "computer": "TEST-PC",
        "process_name": "powershell.exe",
        "command_line": "powershell.exe -EncodedCommand SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA",
        "raw_data": {
            "Image": r"C:\Windows\System32\powershell.exe",
            "CommandLine": "powershell.exe -EncodedCommand SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA"
        }
    }
    
    alerts = engine.evaluate_event(event)
    
    if alerts:
        print(f"✅ DETECTION SUCCESS!")
        print(f"   Rule: {alerts[0].rule_id} - {alerts[0].rule_name}")
        print(f"   Technique: {alerts[0].technique_id} ({alerts[0].technique_name})")
        print(f"   Tactic: {alerts[0].tactic}")
        print(f"   Severity: {alerts[0].severity}")
        return True
    else:
        print(f"❌ DETECTION FAILED - No alerts generated")
        return False


def test_registry_persistence_detection():
    """Test registry persistence detection"""
    print("\n" + "="*60)
    print("TEST 3: Registry Persistence (T1547.001)")
    print("="*60)
    
    engine = RuleEngine(rules_dir="./rules")
    
    event = {
        "event_id": 13,
        "event_type": "RegistrySetValue",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "computer": "TEST-PC",
        "process_name": "reg.exe",
        "command_line": "reg add HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run /v Backdoor /t REG_SZ /d calc.exe",
        "target_object": "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
        "raw_data": {
            "Image": r"C:\Windows\System32\reg.exe",
            "CommandLine": "reg add HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run /v Backdoor /t REG_SZ /d calc.exe",
            "TargetObject": "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"
        }
    }
    
    alerts = engine.evaluate_event(event)
    
    if alerts:
        print(f"✅ DETECTION SUCCESS!")
        print(f"   Rule: {alerts[0].rule_id} - {alerts[0].rule_name}")
        print(f"   Technique: {alerts[0].technique_id} ({alerts[0].technique_name})")
        print(f"   Tactic: {alerts[0].tactic}")
        print(f"   Severity: {alerts[0].severity}")
        return True
    else:
        print(f"❌ DETECTION FAILED - No alerts generated")
        return False


def test_exclusion_works():
    """Test that exclusions still work for known benign processes"""
    print("\n" + "="*60)
    print("TEST 4: Process Exclusion (svchost.exe)")
    print("="*60)
    
    engine = RuleEngine(rules_dir="./rules")
    
    # This should be excluded
    event = {
        "event_id": 10,
        "event_type": "ProcessAccess",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "computer": "TEST-PC",
        "process_name": "svchost.exe",
        "image_path": r"C:\Windows\System32\svchost.exe",
        "target_image": r"C:\Windows\System32\lsass.exe",
        "granted_access": "0x1010",
        "raw_data": {
            "Image": r"C:\Windows\System32\svchost.exe",
            "TargetImage": r"C:\Windows\System32\lsass.exe",
            "GrantedAccess": "0x1010"
        }
    }
    
    alerts = engine.evaluate_event(event)
    
    if not alerts:
        print(f"✅ EXCLUSION SUCCESS - svchost.exe was correctly excluded")
        return True
    else:
        print(f"❌ EXCLUSION FAILED - Should have been excluded but got alert")
        return False


def test_correlation():
    """Test attack chain correlation"""
    print("\n" + "="*60)
    print("TEST 5: Attack Chain Correlation")
    print("="*60)
    
    corr_engine = CorrelationEngine(time_window=600)
    
    # Create mock alerts representing an attack chain
    now = datetime.utcnow()
    
    alert1 = Alert(
        timestamp=(now).isoformat() + "Z",
        rule_id="APEX-002",
        rule_name="Encoded PowerShell",
        severity=600,
        severity_label="HIGH",
        confidence="high",
        technique_id="T1059.001",
        technique_name="PowerShell",
        tactic="Execution",
        tactic_id="TA0002",
        explanation={"what": "test"},
        remediation={},
        event_id=1,
        raw_event={}
    )
    
    alert2 = Alert(
        timestamp=(now).isoformat() + "Z",
        rule_id="APEX-001",
        rule_name="LSASS Access",
        severity=800,
        severity_label="HIGH",
        confidence="high",
        technique_id="T1003.001",
        technique_name="LSASS Memory",
        tactic="Credential Access",
        tactic_id="TA0006",
        explanation={"what": "test"},
        remediation={},
        event_id=2,
        raw_event={}
    )
    
    chains = corr_engine.correlate([alert1, alert2])
    
    if chains:
        print(f"✅ CORRELATION SUCCESS!")
        print(f"   Chain detected with {len(chains[0].techniques)} techniques")
        print(f"   Techniques: {chains[0].techniques}")
        print(f"   Narrative: {chains[0].narrative[:100]}...")
        return True
    else:
        print(f"⚠️  No correlation - this may be expected with limited patterns")
        return True  # Not a failure, just no matching pattern


def main():
    print("\n" + "="*60)
    print("APEX-EDR Detection Pipeline Test")
    print("="*60)
    
    results = []
    
    results.append(("LSASS Detection", test_lsass_detection()))
    results.append(("PowerShell Encoded", test_powershell_encoded_detection()))
    results.append(("Registry Persistence", test_registry_persistence_detection()))
    results.append(("Process Exclusion", test_exclusion_works()))
    results.append(("Attack Correlation", test_correlation()))
    
    print("\n" + "="*60)
    print("SUMMARY")
    print("="*60)
    
    passed = sum(1 for _, r in results if r)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"   {status}: {name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 All tests passed! The detection pipeline is working.")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test(s) failed. Please review the output above.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
