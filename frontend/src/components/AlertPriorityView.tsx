import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert } from '../types';

interface AlertPriorityViewProps {
  alerts: Alert[];
  selectedAlert?: Alert | null;
  onAlertClick?: (alert: Alert) => void;
}

interface PriorityGroup {
  severity: string;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
  alerts: Alert[];
}

const AlertPriorityView: React.FC<AlertPriorityViewProps> = ({
  alerts,
  selectedAlert,
  onAlertClick,
}) => {
  const priorityGroups: PriorityGroup[] = useMemo(() => {
    const groups: PriorityGroup[] = [
      {
        severity: 'CRITICAL',
        label: 'Critical',
        color: '#ff2d55',
        bgColor: 'rgba(255, 45, 85, 0.15)',
        borderColor: 'rgba(255, 45, 85, 0.4)',
        glowColor: 'rgba(255, 45, 85, 0.3)',
        alerts: [],
      },
      {
        severity: 'HIGH',
        label: 'High',
        color: '#ff9500',
        bgColor: 'rgba(255, 149, 0, 0.15)',
        borderColor: 'rgba(255, 149, 0, 0.4)',
        glowColor: 'rgba(255, 149, 0, 0.3)',
        alerts: [],
      },
      {
        severity: 'MEDIUM',
        label: 'Medium',
        color: '#ffcc00',
        bgColor: 'rgba(255, 204, 0, 0.15)',
        borderColor: 'rgba(255, 204, 0, 0.4)',
        glowColor: 'rgba(255, 204, 0, 0.3)',
        alerts: [],
      },
      {
        severity: 'LOW',
        label: 'Low',
        color: '#30d158',
        bgColor: 'rgba(48, 209, 88, 0.15)',
        borderColor: 'rgba(48, 209, 88, 0.4)',
        glowColor: 'rgba(48, 209, 88, 0.3)',
        alerts: [],
      },
      {
        severity: 'INFO',
        label: 'Info',
        color: '#64d2ff',
        bgColor: 'rgba(100, 210, 255, 0.15)',
        borderColor: 'rgba(100, 210, 255, 0.4)',
        glowColor: 'rgba(100, 210, 255, 0.3)',
        alerts: [],
      },
    ];

    alerts.forEach((alert) => {
      // Handle different severity label formats
      const label = alert.severity_label || '';
      const upperLabel = label.toUpperCase();
      
      let matchedGroup: PriorityGroup | undefined;
      
      if (upperLabel.includes('CRIT')) {
        matchedGroup = groups.find(g => g.severity === 'CRITICAL');
      } else if (upperLabel.includes('HIGH')) {
        matchedGroup = groups.find(g => g.severity === 'HIGH');
      } else if (upperLabel.includes('MED')) {
        matchedGroup = groups.find(g => g.severity === 'MEDIUM');
      } else if (upperLabel.includes('LOW')) {
        matchedGroup = groups.find(g => g.severity === 'LOW');
      } else {
        matchedGroup = groups.find(g => g.severity === 'INFO');
      }
      
      if (matchedGroup) {
        matchedGroup.alerts.push(alert);
      }
    });

    return groups.filter((g) => g.alerts.length > 0);
  }, [alerts]);

  const totalAlerts = alerts.length;

  if (alerts.length === 0) {
    return (
      <div className="soc-card text-center py-16">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6"
        >
          <div className="text-7xl">🚨</div>
        </motion.div>
        <motion.h3
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-2xl font-semibold text-white mb-3"
        >
          No Alerts Detected
        </motion.h3>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-gray-400 max-w-md mx-auto"
        >
          Alerts will appear here when security threats are detected in your environment.
        </motion.p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="soc-card"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </span>
              Alert Priority View
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Grouped by severity for quick triage
            </p>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-3xl font-bold text-white">{totalAlerts}</div>
              <div className="text-xs text-gray-500">Total Alerts</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Priority Groups */}
      <AnimatePresence>
        {priorityGroups.map((group, groupIndex) => (
          <motion.div
            key={group.severity}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ delay: groupIndex * 0.1 }}
            className="soc-card"
            style={{
              borderColor: group.borderColor,
              boxShadow: `0 0 20px ${group.glowColor}`,
            }}
          >
            {/* Group Header */}
            <div 
              className="flex items-center justify-between mb-4 pb-4 border-b"
              style={{ borderColor: 'rgba(45, 55, 72, 0.5)' }}
            >
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: groupIndex * 0.1 + 0.2, type: 'spring' }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ 
                    background: group.bgColor,
                    boxShadow: `0 0 15px ${group.glowColor}`,
                  }}
                >
                  <span className="text-lg font-bold" style={{ color: group.color }}>
                    {group.alerts.length}
                  </span>
                </motion.div>
                <div>
                  <h3 className="text-lg font-semibold" style={{ color: group.color }}>
                    {group.label} Priority
                  </h3>
                  <p className="text-xs text-gray-400">
                    Requires immediate attention
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span 
                  className="severity-badge"
                  style={{
                    background: group.bgColor,
                    color: group.color,
                    borderColor: group.borderColor,
                  }}
                >
                  {group.severity}
                </span>
              </div>
            </div>

            {/* Alert Cards */}
            <div className="space-y-3">
              {group.alerts.slice(0, 5).map((alert, alertIndex) => (
                <motion.div
                  key={alert.id || `${alert.rule_id}-${alert.timestamp}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (groupIndex * 0.1) + (alertIndex * 0.05) }}
                  whileHover={{ scale: 1.01, x: 5 }}
                  onClick={() => onAlertClick?.(alert)}
                  className={`soc-card-interactive p-4 rounded-xl cursor-pointer transition-all ${
                    selectedAlert?.id === alert.id ? 'ring-2' : ''
                  }`}
                  style={{
                    background: selectedAlert?.id === alert.id 
                      ? `linear-gradient(135deg, ${group.bgColor}, rgba(26, 35, 50, 0.8))`
                      : 'var(--soc-surface)',
                    borderColor: selectedAlert?.id === alert.id ? group.borderColor : 'var(--soc-border)',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-center gap-2 mb-2">
                        <div 
                          className="w-2 h-2 rounded-full animate-pulse"
                          style={{ background: group.color }}
                        />
                        <span 
                          className="text-xs font-mono font-semibold"
                          style={{ color: group.color }}
                        >
                          {alert.technique_id}
                        </span>
                        <span className="text-xs text-gray-500">•</span>
                        <span className="text-xs text-gray-400">{alert.tactic}</span>
                      </div>

                      {/* Title */}
                      <h4 className="text-sm font-semibold text-white mb-2 line-clamp-1">
                        {alert.rule_name}
                      </h4>

                      {/* What happened */}
                      <p className="text-xs text-gray-400 line-clamp-2">
                        {alert.explanation.what}
                      </p>
                    </div>

                    {/* Time & Details */}
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs text-gray-500">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                      >
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </motion.button>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: 'rgba(45, 55, 72, 0.3)' }}>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-gray-500">
                        Confidence: 
                        <span className={`ml-1 font-semibold ${
                          alert.confidence === 'high' ? 'text-green-400' : 
                          alert.confidence === 'medium' ? 'text-yellow-400' : 
                          'text-gray-400'
                        }`}>
                          {alert.confidence.toUpperCase()}
                        </span>
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {alert.technique_name}
                    </span>
                  </div>
                </motion.div>
              ))}

              {/* Show more if needed */}
              {group.alerts.length > 5 && (
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: (groupIndex * 0.1) + 0.5 }}
                  className="w-full py-2 text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  +{group.alerts.length - 5} more {group.label} alerts
                </motion.button>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default AlertPriorityView;
