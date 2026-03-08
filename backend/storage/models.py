"""
APEX-EDR Data Models
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

class Event(BaseModel):
    """Sysmon event model"""
    id: Optional[int] = None
    timestamp: str
    event_id: int
    event_type: str
    computer: str
    process_name: Optional[str] = None
    command_line: Optional[str] = None
    parent_process_name: Optional[str] = None
    user: Optional[str] = None
    raw_data: Dict[str, Any] = Field(default_factory=dict)

class Alert(BaseModel):
    """Detection alert model"""
    id: Optional[int] = None
    timestamp: str
    rule_id: str
    rule_name: str
    severity: int
    severity_label: str
    confidence: str
    technique_id: str
    technique_name: str
    tactic: str
    tactic_id: str
    explanation: Dict[str, str]
    remediation: Dict[str, str]
    event_id: Optional[int] = None
    raw_event: Dict[str, Any] = Field(default_factory=dict)

class AttackChain(BaseModel):
    """Correlated attack chain model"""
    id: Optional[int] = None
    start_time: str
    end_time: str
    techniques: List[str]
    tactics: List[str]
    narrative: str
    severity: int
    severity_label: str
    confidence: str
    alert_ids: List[int]
    event_count: int