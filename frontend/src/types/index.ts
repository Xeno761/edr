// Type definitions for APEX-EDR

export interface Event {
  id?: number;
  timestamp: string;
  event_id: number;
  event_type: string;
  computer: string;
  process_name?: string;
  command_line?: string;
  parent_process_name?: string;
  user?: string;
  raw_data: Record<string, any>;
}

export interface Alert {
  id?: number;
  timestamp: string;
  rule_id: string;
  rule_name: string;
  severity: number;
  severity_label: string;
  confidence: string;
  technique_id: string;
  technique_name: string;
  tactic: string;
  tactic_id: string;
  explanation: {
    what: string;
    why_dangerous: string;
    attacker_goal: string;
    false_positives: string;
  };
  remediation: {
    immediate: string;
    investigation: string;
  };
  event_id?: number;
  raw_event: Record<string, any>;
}

export interface AttackChain {
  id?: number;
  start_time: string;
  end_time: string;
  techniques: string[];
  tactics: string[];
  narrative: string;
  severity: number;
  severity_label: string;
  confidence: string;
  alert_ids: number[];
  event_count: number;
}

export interface MatrixData {
  [tactic: string]: {
    technique_id: string;
    technique_name: string;
    count: number;
  }[];
}

export interface Statistics {
  total_alerts: number;
  critical_alerts: number;
  high_alerts: number;
  medium_alerts: number;
  low_alerts: number;
  top_techniques: {
    technique: string;
    count: number;
  }[];
}

export interface WebSocketMessage {
  type: 'new_event' | 'new_detections';
  event?: Event;
  detections?: Alert[];
  chains?: AttackChain[];
}