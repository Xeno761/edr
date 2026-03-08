# APEX-EDR System Architecture

## 1. High-Level System Architecture

```mermaid
graph TB
    subgraph "User Layer"
        UI[React Frontend<br/>localhost:3000]
    end
    
    subgraph "API Layer"
        API[FastAPI Backend<br/>localhost:8000]
    end
    
    subgraph "Detection Layer"
        RE[Rule Engine]
        CE[Correlation Engine]
    end
    
    subgraph "Data Layer"
        DB[(SQLite<br/>apex_edr.db)]
    end
    
    UI -->|HTTP/WebSocket| API
    API --> RE
    API --> CE
    RE --> DB
    CE --> DB
```

## 2. Data Flow Diagram

```mermaid
sequenceDiagram
    participant E as Event Source<br/>(Sysmon/Simulation)
    participant API as FastAPI
    participant RE as Rule Engine
    participant CE as Correlation Engine
    participant DB as Database
    participant UI as React Frontend
    
    E->>API: POST /api/simulate-event
    API->>RE: evaluate_event(event)
    RE->>RE: Match against rules
    
    alt Detection Found
        RE-->>API: Alert
        API->>DB: save_alert()
        API->>CE: correlate(alerts)
        CE->>CE: Match attack patterns
        CE-->>API: AttackChain
        API->>DB: save_attack_chain()
    else No Detection
        RE-->>API: No alert
    end
    
    API-->>UI: WebSocket push
    UI->>UI: Update dashboard
```

## 3. Detection Pipeline

```mermaid
graph LR
    subgraph Input
        Event[Raw Event<br/>JSON]
    end
    
    subgraph Processing
        Parse[Event Parser]
        Norm[Normalize Fields]
        Match[Rule Matching]
    end
    
    subgraph Rules
        R1[PowerShell<br/>T1059.001]
        R2[Registry<br/>T1547.001]
        R3[LSASS<br/>T1003.001]
        R4[...<br/>...]
    end
    
    subgraph Output
        Alert[Alert + MITRE]
        Chain[Attack Chain]
    end
    
    Event --> Parse --> Norm --> Match
    Match --> R1
    Match --> R2
    Match --> R3
    Match --> R4
    R1 --> Alert
    R2 --> Alert
    R3 --> Alert
    Alert --> Chain
```

## 4. Kill Chain Generation Flow

```mermaid
graph TD
    subgraph Input
        NewAlert[New Alert]
    end
    
    subgraph Correlation Engine
        Check{Active Chain<br/>Exists?}
        
        Extend[Extend Existing<br/>Chain]
        Create[Create New<br/>Chain]
        Match[Match Attack<br/>Pattern]
        
        Check -->|Yes| Extend
        Check -->|No| Create
        
        Extend --> Match
        Create --> Match
    end
    
    subgraph Patterns
        P1[Execution → Persistence]
        P2[Credential Access → C2]
        P3[Ransomware Chain]
        Pn[35+ Patterns]
    end
    
    subgraph Output
        Chain[AttackChain<br/>with Narrative]
    end
    
    Match --> P1
    Match --> P2
    Match --> P3
    Match --> Pn
    P1 --> Chain
    P2 --> Chain
    P3 --> Chain
    Pn --> Chain
```

## 5. Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                       │
├─────────────────────────────────────────────────────────────┤
│  Components/                                               │
│  ├── Dashboard.tsx         - Main view with KPIs            │
│  ├── SecurityMetricsDashboard - Charts & statistics         │
│  ├── AlertCard.tsx        - Alert display card             │
│  ├── AlertTable.tsx       - Sortable alert table          │
│  ├── AttackMatrix.tsx      - MITRE ATT&CK heatmap          │
│  ├── KillChainTimeline.tsx - Attack chain visualization     │
│  └── AnalystStoryView.tsx  - Investigation report          │
│                                                              │
│  Services/                                                  │
│  ├── api.ts              - REST API client                 │
│  └── websocket.ts        - Real-time event stream           │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                     BACKEND (FastAPI)                        │
├─────────────────────────────────────────────────────────────┤
│  api/routes.py                                              │
│  ├── GET  /api/events        - Fetch system events           │
│  ├── GET  /api/alerts       - Fetch detection alerts       │
│  ├── GET  /api/attack-chains - Fetch kill chains            │
│  ├── GET  /api/attack-matrix - Fetch MITRE heatmap          │
│  ├── GET  /api/stats        - Dashboard statistics          │
│  └── POST /api/simulate-event - Inject test event           │
│                                                              │
│  detection/                                                 │
│  ├── rule_engine.py       - Pattern matching engine          │
│  └── correlation_engine.py - Attack chain builder            │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                   STORAGE (SQLite)                          │
├─────────────────────────────────────────────────────────────┤
│  Tables:                                                    │
│  ├── events          - Raw Sysmon events                    │
│  ├── alerts          - Detection alerts with MITRE data      │
│  └── attack_chains   - Correlated kill chains               │
└─────────────────────────────────────────────────────────────┘
```

## 6. Detection Rule Structure

```json
{
  "rule_id": "APEX-001",
  "name": "Suspicious PowerShell Execution",
  "conditions": {
    "event_id": 1,
    "process_name": "powershell.exe",
    "command_line": ["*-enc*", "*bypass*"]
  },
  "attack_metadata": {
    "technique_id": "T1059.001",
    "technique_name": "PowerShell",
    "tactic": "Execution"
  },
  "severity": {
    "base_score": 700,
    "confidence": "high"
  }
}
```

## 7. Attack Chain Data Model

```python
class AttackChain:
    start_time: str        # ISO timestamp
    end_time: str          # ISO timestamp
    techniques: List[str]  # ["T1059.001", "T1003.001"]
    tactics: List[str]     # ["Execution", "Credential Access"]
    narrative: str        # "Attack progression: initial execution..."
    severity: int          # 0-1000
    severity_label: str    # "CRITICAL", "HIGH", etc.
    confidence: str       # "low", "medium", "high"
    alert_ids: List[int]  # Related alert IDs
    event_count: int      # Number of events
```

## 8. API Response Format

### GET /api/stats
```json
{
  "total_alerts": 150,
  "critical_alerts": 12,
  "high_alerts": 45,
  "medium_alerts": 60,
  "low_alerts": 33,
  "top_techniques": [
    {"technique": "T1059.001 - PowerShell", "count": 45},
    {"technique": "T1003.001 - LSASS", "count": 23}
  ]
}
```

### GET /api/attack-chains
```json
{
  "chains": [
    {
      "id": 1,
      "start_time": "2026-02-20T10:00:00",
      "end_time": "2026-02-20T10:15:00",
      "techniques": ["T1059.001", "T1003.001", "T1071.001"],
      "tactics": ["Execution", "Credential Access", "Command and Control"],
      "narrative": "Attack progression: initial execution, credential access, and finally command and control.",
      "severity": 950,
      "severity_label": "CRITICAL",
      "confidence": "high"
    }
  ]
}
```
