# FRONTEND EXECUTION GUIDE

## Setup Steps

### 1. Navigate to Frontend Directory

```powershell
cd C:\apex-edr\frontend
```

### 2. Install Dependencies

```powershell
npm install
```

This will install:
- React 18.2.0
- TypeScript 5.3.3
- TailwindCSS 3.3.6
- Recharts 2.10.3
- Axios 1.6.2

### 3. Start Development Server

```powershell
npm start
```

The frontend will start on **http://localhost:3000**

### 4. Build for Production (Optional)

```powershell
npm run build
```

***

## Testing the Complete System

### Full System Startup (3 Terminals)

**Terminal 1 - Backend:**
```powershell
cd C:\apex-edr\backend
python main.py
```

**Terminal 2 - Frontend:**
```powershell
cd C:\apex-edr\frontend
npm start
```

**Terminal 3 - Simulations:**
```powershell
cd C:\apex-edr\simulations
python sim_lsass_access.py
```

### Expected Results

1. **Backend Console:**
   ```
   🚨 ALERT: LSASS Memory Access (Severity: HIGH)
   ⚠️  ATTACK CHAIN DETECTED: 3 techniques
   ```

2. **Frontend Dashboard:**
   - Live event stream updates
   - Alert cards appear with animations
   - ATT&CK matrix populates
   - Kill chain timeline shows attack progression

3. **Browser Console:**
   ```
   WebSocket connected
   Received new detection: APEX-001
   ```

***

## Frontend Features Overview

### 1. Dashboard
- Real-time statistics
- Connection status indicator
- Tabbed interface (Alerts / ATT&CK Matrix / Kill Chain)

### 2. Event Stream (Left Panel)
- Live Sysmon events
- Color-coded by event type
- Event type filtering
- Auto-scroll with animations

### 3. Alert Cards
- Severity badges with colors
- MITRE ATT&CK technique display
- Expandable details
- Hover effects

### 4. ATT&CK Matrix
- Heatmap visualization
- Tactic columns
- Technique tiles with counts
- Color intensity based on frequency

### 5. Kill Chain Timeline
- Horizontal tactic progression
- Attack narrative display
- Technique badges
- Severity indicators

### 6. Alert Detail Panel
- Full explanation (what/why/how)
- MITRE ATT&CK context
- Remediation steps
- Raw event data
- Modal overlay

***

## Troubleshooting Frontend

### Issue: "npm: command not found"

**Solution:**
```powershell
# Install Node.js from https://nodejs.org
# Verify installation
node --version
npm --version
```

### Issue: "Port 3000 already in use"

**Solution:**
```powershell
# Kill process using port 3000
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force

# Or use different port
$env:PORT=3001
npm start
```

### Issue: "Module not found" errors

**Solution:**
```powershell
# Delete node_modules and reinstall
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

### Issue: "Failed to compile" - TailwindCSS errors

**Solution:**
```powershell
# Verify postcss.config.js and tailwind.config.js exist
# Clear cache and rebuild
npm run build
```

### Issue: WebSocket connection fails

**Solution:**
- Ensure backend is running on port 8000
- Check browser console for errors
- Verify CORS settings in backend config
