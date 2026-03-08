import React from 'react';
import { motion } from 'framer-motion';
import { Alert } from '../../types';
import { 
  Clock, 
  Shield,
  TrendingUp,
  Users,
  Database
} from 'lucide-react';

interface AlertTableProps {
  alerts: Alert[];
  selectedAlert?: Alert | null;
  onAlertClick: (alert: Alert) => void;
  compact?: boolean;
}

const SEVERITY_COLORS = {
  CRITICAL: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
  HIGH: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
  MEDIUM: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  LOW: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' },
  INFO: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
};

const TACTIC_COLORS = {
  'Reconnaissance': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  'Resource Development': 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  'Initial Access': 'bg-red-500/10 text-red-400 border-red-500/30',
  'Execution': 'bg-orange-500/10 text-orange-400 border-orange-500/30',
  'Persistence': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  'Privilege Escalation': 'bg-pink-500/10 text-pink-400 border-pink-500/30',
  'Defense Evasion': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
  'Credential Access': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  'Discovery': 'bg-green-500/10 text-green-400 border-green-500/30',
  'Lateral Movement': 'bg-teal-500/10 text-teal-400 border-teal-500/30',
  'Collection': 'bg-lime-500/10 text-lime-400 border-lime-500/30',
  'Command and Control': 'bg-violet-500/10 text-violet-400 border-violet-500/30',
  'Exfiltration': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  'Impact': 'bg-rose-500/10 text-rose-400 border-rose-500/30',
};

export const AlertTable: React.FC<AlertTableProps> = ({
  alerts,
  selectedAlert,
  onAlertClick,
  compact = false
}) => {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getSeverityColor = (severity: string) => {
    const upperSeverity = severity.toUpperCase();
    if (upperSeverity.includes('CRIT')) return SEVERITY_COLORS.CRITICAL;
    if (upperSeverity.includes('HIGH')) return SEVERITY_COLORS.HIGH;
    if (upperSeverity.includes('MED')) return SEVERITY_COLORS.MEDIUM;
    if (upperSeverity.includes('LOW')) return SEVERITY_COLORS.LOW;
    return SEVERITY_COLORS.INFO;
  };

  const getTacticColor = (tactic: string) => {
    return TACTIC_COLORS[tactic as keyof typeof TACTIC_COLORS] || 'bg-gray-500/10 text-gray-400 border-gray-500/30';
  };

  if (alerts.length === 0) {
    return (
      <div className="soc-card text-center py-12">
        <div className="text-6xl mb-4">🔍</div>
        <h3 className="text-lg font-semibold text-white mb-2">No Alerts Found</h3>
        <p className="text-gray-400">No security alerts match your current filters</p>
      </div>
    );
  }

  return (
    <div className="soc-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-soc-border">
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Rule</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Technique</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Tactic</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Host</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Process</th>
              {!compact && (
                <>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-soc-border">
            {alerts.map((alert, index) => {
              const severityColor = getSeverityColor(alert.severity_label);
              const tacticColor = getTacticColor(alert.tactic);
              const isSelected = selectedAlert?.id === alert.id;
              
              return (
                <motion.tr
                  key={alert.id || `${alert.rule_id}-${alert.timestamp}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  onClick={() => onAlertClick(alert)}
                  className={`cursor-pointer group hover:bg-soc-darker/50 transition-colors ${
                    isSelected ? 'bg-soc-darker/70 border-l-2 border-cyan-500/50' : ''
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <div>
                        <div className="text-sm font-medium text-white">
                          {formatTime(alert.timestamp).split(',')[1]}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatTime(alert.timestamp).split(',')[0]}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className={`inline-flex items-center gap-2 px-2 py-1 rounded-lg border ${severityColor.bg} ${severityColor.border} ${severityColor.text}`}>
                      <Shield className="w-3 h-3" />
                      <span className="text-xs font-medium">{alert.severity_label}</span>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className="max-w-xs">
                      <div className="text-sm font-medium text-white truncate">
                        {alert.rule_name}
                      </div>
                      <div className="text-xs text-gray-400 truncate">
                        {alert.explanation.what}
                      </div>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-cyan-400" />
                      <span className="text-sm font-mono text-cyan-400">{alert.technique_id}</span>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className={`inline-flex items-center gap-2 px-2 py-1 rounded-lg border ${tacticColor}`}>
                      <Users className="w-3 h-3" />
                      <span className="text-xs font-medium">{alert.tactic}</span>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-300">{alert.raw_event.computer || 'Unknown'}</span>
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className="max-w-xs">
                      <div className="text-sm font-mono text-white truncate">
                        {alert.raw_event.process_name || 'Unknown'}
                      </div>
                      <div className="text-xs text-gray-400 font-mono truncate">
                        PID: {alert.raw_event.process_pid || 'N/A'}
                      </div>
                    </div>
                  </td>
                  
                  {!compact && (
                    <>
                      <td className="py-3 px-4">
                        <div className="text-sm text-gray-300">{alert.raw_event.user || 'Unknown'}</div>
                      </td>
                      
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-soc-border rounded-full h-2">
                            <div 
                              className="h-2 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full"
                              style={{ width: `${alert.severity * 20}%` }}
                            ></div>
                          </div>
                          <span className="text-sm text-gray-300 font-mono">{alert.severity}</span>
                        </div>
                      </td>
                    </>
                  )}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AlertTable;