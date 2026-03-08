// Shared severity utilities - centralized for consistency

export interface SeverityStyle {
  color: string;
  bgColor: string;
  borderColor: string;
  label: string;
}

// Tailwind classes format (for className)
export const SEVERITY_CLASSES: Record<string, SeverityStyle> = {
  CRITICAL: { 
    color: '#f85149', 
    bgColor: 'rgba(248, 81, 73, 0.15)', 
    borderColor: 'rgba(248, 81, 73, 0.3)',
    label: 'Critical'
  },
  HIGH: { 
    color: '#f0883e', 
    bgColor: 'rgba(240, 136, 62, 0.15)', 
    borderColor: 'rgba(240, 136, 62, 0.3)',
    label: 'High'
  },
  MEDIUM: { 
    color: '#d29922', 
    bgColor: 'rgba(210, 153, 34, 0.15)', 
    borderColor: 'rgba(210, 153, 34, 0.3)',
    label: 'Medium'
  },
  LOW: { 
    color: '#3fb950', 
    bgColor: 'rgba(63, 185, 80, 0.15)', 
    borderColor: 'rgba(63, 185, 80, 0.3)',
    label: 'Low'
  },
  INFO: { 
    color: '#58a6ff', 
    bgColor: 'rgba(88, 166, 255, 0.15)', 
    borderColor: 'rgba(88, 166, 255, 0.3)',
    label: 'Info'
  },
};

// Chart colors (hex format for Recharts)
export const SEVERITY_CHART_COLORS: Record<string, string> = {
  CRITICAL: '#dc2626',
  HIGH: '#ea580c',
  MEDIUM: '#ca8a04',
  LOW: '#16a34a',
  INFO: '#0284c7',
};

// Tailwind class-based format
export const SEVERITY_TAILWIND: Record<string, { bg: string; text: string; border: string }> = {
  CRITICAL: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
  HIGH: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
  MEDIUM: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  LOW: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' },
  INFO: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
};

// Get severity key from any label format
export const getSeverityKey = (severity: string): string => {
  const upper = severity.toUpperCase();
  if (upper.includes('CRIT')) return 'CRITICAL';
  if (upper.includes('HIGH')) return 'HIGH';
  if (upper.includes('MED')) return 'MEDIUM';
  if (upper.includes('LOW')) return 'LOW';
  return 'INFO';
};

// Get style object for inline styles
export const getSeverityStyle = (severity: string): SeverityStyle => {
  const key = getSeverityKey(severity);
  return SEVERITY_CLASSES[key] || SEVERITY_CLASSES.INFO;
};

// Get chart color hex
export const getSeverityChartColor = (severity: string): string => {
  const key = getSeverityKey(severity);
  return SEVERITY_CHART_COLORS[key] || SEVERITY_CHART_COLORS.INFO;
};

// Get Tailwind classes
export const getSeverityTailwind = (severity: string): { bg: string; text: string; border: string } => {
  const key = getSeverityKey(severity);
  return SEVERITY_TAILWIND[key] || SEVERITY_TAILWIND.INFO;
};

// Tactic colors (MITRE ATT&CK)
export const TACTIC_COLORS: Record<string, string> = {
  'Initial Access': '#dc2626',
  'Execution': '#ea580c',
  'Persistence': '#ca8a04',
  'Privilege Escalation': '#16a34a',
  'Defense Evasion': '#0891b2',
  'Credential Access': '#7c3aed',
  'Discovery': '#db2777',
  'Lateral Movement': '#e11d48',
  'Collection': '#d97706',
  'Command and Control': '#0d9488',
  'Exfiltration': '#4f46e5',
  'Impact': '#991b1b',
};

export const getTacticColor = (tactic: string): string => {
  return TACTIC_COLORS[tactic] || '#6b7280';
};
