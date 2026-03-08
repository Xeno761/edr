# APEX-EDR: Advanced Endpoint Detection & Response

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-blue" alt="Version">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/Stack-React%20%2B%20FastAPI-orange" alt="Stack">
</p>

A real-time Endpoint Detection and Response (EDR) dashboard with MITRE ATT&CK integration, kill chain correlation, and attack narrative generation.

## 🎯 Problem Statement

Traditional security monitoring produces overwhelming amounts of raw events. Security analysts need:
- **Real-time threat visibility** with contextual attack information
- **MITRE ATT&CK alignment** to understand adversary tactics
- **Attack chain correlation** to see the complete attack story
- **Professional SOC-grade interface** for incident response

## 🎯 Objectives

1. Build a real-time EDR monitoring dashboard
2. Implement rule-based detection with MITRE ATT&CK mapping
3. Create intelligent kill chain correlation
4. Generate analyst-friendly attack narratives
5. Provide professional SOC analyst UI

## ✨ Features

### Core Detection
- **Real-time Sysmon Event Monitoring** - Captures Windows process, registry, network events
- **Rule-based Detection Engine** - Pattern matching against 13+ MITRE techniques
- **MITRE ATT&CK Integration** - Automatic tactic and technique mapping

### Visualization
- **SOC Dashboard** - KPI cards, severity distribution, attack timeline
- **ATT&CK Matrix** - Interactive heatmap showing technique frequency
- **Kill Chain Timeline** - Visual attack progression with timestamps
- **Analyst Reports** - Structured incident documentation

### Analysis Tools
- **Alert Triage View** - Filterable, sortable alert table
- **Investigation Panel** - Detailed alert breakdown with remediation
- **Attack Graph** - Network visualization of related events

## 🛠 Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Framer Motion |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Backend** | FastAPI, Python 3.8+ |
| **Database** | SQLite (production: PostgreSQL) |
| **Detection** | Custom rule engine with pattern matching |

## 📁 Project Structure

```
apex-edr/
├── backend/
│   ├── api/              # FastAPI routes
│   ├── detection/       # Rule engine & correlation
│   ├── rules/           # MITRE ATT&CK detection rules
│   ├── storage/         # SQLite database layer
│   ├── collectors/      # Event collection (Sysmon)
│   ├── narrative/       # Attack narrative generation
│   └── main.py          # Application entry
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── services/    # API & WebSocket clients
│   │   ├── types/       # TypeScript definitions
│   │   └── utils/       # Shared utilities
│   └── package.json
├── simulations/          # Attack simulation scripts
├── scripts/              # Setup & startup scripts
└── config/              # System configuration
```

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### One-Click Setup (Windows)

```powershell
# Run the combined setup + start script
.\scripts\run_all.ps1
```

### Manual Setup

#### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend
```bash
cd frontend
npm install
npm start
```

### Access the Dashboard
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## 🎮 Running Simulations

Generate realistic attack data to see the dashboard in action:

```powershell
# Full APT kill chain simulation
.\simulations\sim_full_attack_chain.ps1

# Ransomware simulation
.\simulations\sim_ransomware.ps1

# PowerShell encoded command
.\simulations\sim_encoded_powershell.ps1

# LSASS credential dumping
python .\simulations\sim_lsass_access.py
```

## 🔍 How It Works

### 1. Event Collection
Sysmon events are collected via Windows Event Log API or simulation scripts.

### 2. Rule Detection
The rule engine evaluates each event against MITRE ATT&CK patterns:
```python
# Example: PowerShell encoded command detection
if "-enc" in command_line or "-encodedcommand" in command_line:
    alert = Alert(
        technique_id="T1059.001",
        tactic="Execution",
        severity=850  # HIGH
    )
```

### 3. Kill Chain Correlation
The correlation engine groups related alerts into attack chains:
```
Initial Access → Execution → Persistence → C2
```

### 4. Visualization
The frontend displays aggregated data with:
- Real-time KPI cards
- Severity distribution charts
- MITRE ATT&CK heatmap
- Interactive kill chain timeline

## 📊 MITRE ATT&CK Coverage

| Tactic | Techniques Detected |
|--------|---------------------|
| Execution | PowerShell, WMI, Commands |
| Persistence | Registry Run Keys, Scheduled Tasks |
| Privilege Escalation | Token Impersonation |
| Credential Access | LSASS, SAM Database |
| Discovery | System Enumeration |
| Defense Evasion | Disable AV, Process Injection |
| Lateral Movement | Pass-the-Hash |
| Command & Control | C2 Connections |

## 🎨 UI Features

- **Dark/Light Theme** - Toggle between modes
- **Real-time Updates** - Live event stream via WebSocket
- **Responsive Design** - Works on desktop and laptop screens
- **Professional SOC Aesthetic** - CrowdStrike/SentinelOne inspired

## 🔧 Configuration

Edit `config/apex_config.yaml` to adjust:
- Detection thresholds
- Time windows for correlation
- Logging levels

## 📝 API Endpoints

| Endpoint | Description |
|---------|-------------|
| `GET /api/events` | Recent system events |
| `GET /api/alerts` | Generated alerts |
| `GET /api/attack-chains` | Kill chain data |
| `GET /api/attack-matrix` | MITRE heatmap |
| `GET /api/stats` | Dashboard statistics |
| `GET /api/health` | System health check |
| `POST /api/simulate-event` | Inject test event |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- MITRE ATT&CK Framework
- Sysmon Event Logging
- FastAPI & React Communities
