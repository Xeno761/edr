# APEX-EDR Demo Flow Guide

## Demo Preparation Checklist

- [ ] Backend server running on port 8000
- [ ] Frontend server running on port 3000
- [ ] Browser opened to http://localhost:3000

---

## Exact Demo Commands (In Order)

### Step 1: Reset Database
**Action:** Click "Reset DB" button in frontend header
**Expected:** Confirmation dialog → Database cleared

### Step 2: Run Basic Kill Chain
```powershell
.\simulations\sim_killchain.ps1
```
**Expected Results:**
- 2 alerts generated
- Timeline shows spike
- Kill Chains tab shows 1 chain
- Severity: Medium/Low

### Step 3: Run Full Attack Chain (Recommended)
```powershell
.\simulations\sim_full_attack_chain.ps1
```
**Expected Results:**
- 5+ alerts generated
- Multiple severity levels (High, Medium)
- Kill chain with 3-5 techniques
- MITRE Matrix updates with techniques
- Dashboard shows elevated threat count

### Step 4: Run Ransomware Demo
```powershell
.\simulations\sim_ransomware.ps1
```
**Expected Results:**
- 6+ alerts
- Critical severity appears
- Kill chain shows full progression
- Timeline shows sustained activity

---

## Visual Results by Page

### Dashboard Overview
| Metric | After Basic | After Full | After Ransomware |
|--------|------------|------------|------------------|
| Total Alerts | 2 | 5+ | 6+ |
| Critical | 0 | 0-1 | 1-2 |
| High | 0 | 1-2 | 2-3 |
| Techniques | 2 | 4-5 | 5-6 |

### MITRE ATT&CK Matrix
- After basic: 2 techniques highlighted
- After full: 4-5 techniques highlighted  
- After ransomware: 6+ techniques highlighted

### Kill Chains Tab
- Shows correlated attack sequences
- Each chain displays:
  - Start/end times
  - Techniques in order
  - Severity
  - Narrative

---

## Backup Demos (If Primary Fails)

### Quick PowerShell Demo
```powershell
.\simulations\sim_encoded_powershell.ps1
```
Shows single technique detection

### Credential Access Demo
```bash
python simulations/sim_lsass_access.py
```
Shows LSASS detection

### C2 Demo
```bash
python simulations/sim_c2_connection.py
```
Shows command & control detection

---

## What to Explain During Demo

### Slide 1: System Overview
> "APEX-EDR is a real-time endpoint detection and response dashboard that maps every detection to MITRE ATT&CK framework and automatically correlates related alerts into kill chains."

### Slide 2: Detection
> "Each simulation sends events to our detection engine, which evaluates against 13+ MITRE techniques. Every alert automatically includes technique ID, tactic, and remediation guidance."

### Slide 3: Kill Chain
> "The correlation engine groups related alerts into kill chains. Notice how Execution → Credential Access → C2 are connected automatically."

### Slide 4: Visualization
> "The dashboard provides real-time KPI cards, severity distribution, MITRE heatmap, and interactive kill chain timeline."

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| No alerts appear | Check backend console for errors |
| Dashboard stuck loading | Refresh browser |
| No kill chains | Run sim_full_attack_chain.ps1 |
| Matrix empty | Run any simulation to populate |

---

## Demo Timing

| Phase | Duration | Action |
|-------|----------|--------|
| Introduction | 2 min | System overview |
| Setup | 1 min | Reset DB, run simulation |
| Walkthrough | 5 min | Show each page |
| Q&A | 5 min | Answer questions |
| **Total** | **~13 min** | |

---

## Final Verification

Before presenting, verify:
1. [ ] Alerts count > 0
2. [ ] Kill Chains tab shows chains
3. [ ] MITRE Matrix has highlighted cells
4. [ ] Timeline shows activity

If all checked → **READY TO PRESENT**
