# APEX-EDR Beginner Guide

Welcome to APEX-EDR! This guide explains the project in simple terms.

## What is APEX-EDR?

APEX-EDR is a **cybersecurity dashboard** that:
- Monitors computer events in real-time
- Detects suspicious activities
- Shows attack patterns using MITRE ATT&CK framework
- Helps security analysts investigate threats

## Project Folders Explained

```
apex-edr/
├── backend/           # Python server (does the detection)
│   ├── api/          # API endpoints (how frontend talks to backend)
│   ├── detection/    # Detection logic (finds threats)
│   ├── rules/        # Detection rules (what patterns to look for)
│   └── storage/      # Database (saves events/alerts)
├── frontend/          # React app (what you see in browser)
│   ├── src/
│   │   ├── components/  # UI pieces (buttons, cards, charts)
│   │   └── services/   # API clients
├── simulations/      # Test attack scripts (generates fake attacks)
└── scripts/          # Setup scripts
```

## How the System Works (Simple)

### 1. Events Come In
When something happens on a computer (like a program running), it's called an **event**.

Example events:
- A process starts
- A file is created
- A network connection is made
- A registry key changes

### 2. Detection Rules Check Events
The backend has **rules** that look for suspicious patterns.

Example rule:
```
IF process_name = "powershell.exe" 
AND command_line contains "-enc"
THEN alert = "Encoded PowerShell Command"
```

### 3. Alerts are Created
When a rule matches, an **alert** is created with:
- What was detected (technique)
- Why it's bad (explanation)
- How to fix it (remediation)
- MITRE ATT&CK info (tactic, technique)

### 4. Kill Chains Connect Alerts
The **correlation engine** groups related alerts together:

```
Alert 1: PowerShell execution (Execution)
Alert 2: LSASS access (Credential Access)
Alert 3: Network to bad IP (Command & Control)
           ↓
Combined into: Kill Chain "Credential Theft + C2"
```

### 5. Dashboard Shows Everything
The frontend displays:
- Total alerts count
- Severity breakdown (Critical/High/Medium/Low)
- Attack timeline
- MITRE ATT&CK matrix
- Kill chain visualizations

## What are MITRE ATT&CK Techniques?

MITRE ATT&CK is a framework that categorizes attack methods. 

| Tactic | Example Techniques |
|--------|-------------------|
| Execution | Running malicious scripts |
| Persistence | Making malware survive reboot |
| Privilege Escalation | Getting admin rights |
| Credential Access | Stealing passwords |
| Discovery | Finding sensitive files |
| Lateral Movement | Spreading to other computers |

## Understanding the API

The frontend talks to backend using these URLs:

| Endpoint | What it returns |
|---------|----------------|
| `GET /api/events` | Recent computer events |
| `GET /api/alerts` | Detected threats |
| `GET /api/attack-chains` | Combined attack sequences |
| `GET /api/stats` | Dashboard numbers |
| `GET /api/attack-matrix` | MITRE heatmap data |

## Running Simulations

To see the dashboard in action, run simulations:

```powershell
# PowerShell simulations
.\simulations\sim_killchain.ps1
.\simulations\sim_full_attack_chain.ps1

# Python simulations  
python .\simulations\sim_lsass_access.py
python .\simulations\sim_c2_connection.py
```

These send fake attack events to the system, which then detects them and shows alerts!

## Key Files

### Backend
- `backend/api/routes.py` - API endpoints
- `backend/detection/rule_engine.py` - Detection logic
- `backend/detection/correlation_engine.py` - Kill chain builder
- `backend/rules/` - Detection rules (JSON files)

### Frontend
- `frontend/src/components/Dashboard.tsx` - Main page
- `frontend/src/services/api.ts` - Backend communication

## Starting the Project

```powershell
# One-click start
.\scripts\run_all.ps1
```

This starts:
- Backend at http://localhost:8000
- Frontend at http://localhost:3000

## Understanding Alert Severity

| Level | Color | Meaning |
|-------|-------|---------|
| CRITICAL | Red | Immediate action needed |
| HIGH | Orange | Serious threat, monitor closely |
| MEDIUM | Yellow | Investigate when possible |
| LOW | Green | Informational only |

## Troubleshooting

**No data showing?**
→ Run a simulation script to generate events

**Backend won't start?**
→ Check Python is installed: `python --version`
→ Install dependencies: `pip install -r backend/requirements.txt`

**Frontend won't start?**
→ Check Node is installed: `node --version`
→ Install dependencies: `cd frontend && npm install`

## Next Steps for Learning

1. Read the main README.md for full overview
2. Check docs/ARCHITECTURE.md for technical details
3. Try running each simulation script
4. Look at the detection rules in backend/rules/
5. Examine how alerts flow from backend to frontend

Happy exploring! 🔒
