import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AttackChain } from '../types';

interface AnalystStoryViewProps {
  alerts: Alert[];
  attackChains: AttackChain[];
  selectedChain?: AttackChain | null;
  onAlertClick?: (alert: Alert) => void;
}

interface StoryStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  technique: string;
  tactic: string;
  timestamp: string;
  severity: string;
  alert: Alert;
}

const TACTIC_ICONS: Record<string, string> = {
  'Initial Access': '🚪',
  'Execution': '⚡',
  'Persistence': '🔒',
  'Privilege Escalation': '⬆️',
  'Defense Evasion': '🛡️',
  'Credential Access': '🔑',
  'Discovery': '🔍',
  'Lateral Movement': '↔️',
  'Collection': '📦',
  'Command and Control': '🎯',
  'Exfiltration': '📤',
  'Impact': '💥',
};

const SEVERITY_STYLES: Record<string, { color: string; bgColor: string; borderColor: string }> = {
  CRITICAL: { color: '#ff2d55', bgColor: 'rgba(255, 45, 85, 0.15)', borderColor: 'rgba(255, 45, 85, 0.4)' },
  HIGH: { color: '#ff9500', bgColor: 'rgba(255, 149, 0, 0.15)', borderColor: 'rgba(255, 149, 0, 0.4)' },
  MEDIUM: { color: '#ffcc00', bgColor: 'rgba(255, 204, 0, 0.15)', borderColor: 'rgba(255, 204, 0, 0.4)' },
  LOW: { color: '#30d158', bgColor: 'rgba(48, 209, 88, 0.15)', borderColor: 'rgba(48, 209, 88, 0.4)' },
  INFO: { color: '#64d2ff', bgColor: 'rgba(100, 210, 255, 0.15)', borderColor: 'rgba(100, 210, 255, 0.4)' },
};

const AnalystStoryView: React.FC<AnalystStoryViewProps> = ({
  alerts,
  selectedChain,
  onAlertClick,
}) => {
  // Build story from attack chain or individual alerts
  const storySteps: StoryStep[] = useMemo(() => {
    const chain = selectedChain;
    
    if (chain) {
      // Build story from attack chain
      const steps: StoryStep[] = chain.tactics.map((tactic, index) => {
        const technique = chain.techniques[index] || 'Unknown';
        const relatedAlert = alerts.find(a => 
          a.tactic === tactic || 
          a.technique_id === technique ||
          chain.alert_ids.includes(a.id || 0)
        ) || alerts[index];

        return {
          id: `step-${chain.id}-${index}`,
          stepNumber: index + 1,
          title: `${tactic} Detected`,
          description: relatedAlert?.explanation?.what || `Attack technique ${technique} was executed`,
          technique,
          tactic,
          timestamp: chain.start_time,
          severity: relatedAlert?.severity_label || 'MEDIUM',
          alert: relatedAlert!,
        };
      });
      return steps;
    }

    // Build story from individual alerts (chronological - oldest first at top, latest at bottom)
    const reversedAlerts = alerts.slice(0, 8).reverse();
    return reversedAlerts.map((alert, index) => ({
      id: `step-alert-${alert.id || index}`,
      stepNumber: index + 1,
      title: `${alert.tactic}: ${alert.rule_name}`,
      description: alert.explanation.what,
      technique: alert.technique_id,
      tactic: alert.tactic,
      timestamp: alert.timestamp,
      severity: alert.severity_label,
      alert,
    }));
  }, [alerts, selectedChain]);

  if (storySteps.length === 0) {
    return (
      <div className="soc-card text-center py-16">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6"
        >
          <div className="text-7xl">📖</div>
        </motion.div>
        <motion.h3
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-2xl font-semibold text-white mb-3"
        >
          No Attack Story Available
        </motion.h3>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-gray-400 max-w-md mx-auto"
        >
          Attack narratives will be generated when correlated attack patterns are detected.
        </motion.p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="soc-card"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </span>
              Analyst Story View
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Step-by-step attack narrative
            </p>
          </div>

          {selectedChain && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-400">
                Attack Chain #{selectedChain.id}
              </span>
              <span className={`severity-badge ${getSeverityBadgeClass(selectedChain.severity_label)}`}>
                {selectedChain.severity_label}
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Story Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-cyan-500 via-purple-500 to-pink-500" />

        {/* Steps */}
        <div className="space-y-6">
          <AnimatePresence>
            {storySteps.map((step, index) => {
              const severityStyle = SEVERITY_STYLES[step.severity] || SEVERITY_STYLES.INFO;
              const tacticIcon = TACTIC_ICONS[step.tactic] || '📋';
              const isLast = index === storySteps.length - 1;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  transition={{ delay: index * 0.15, type: 'spring' }}
                  className="relative flex gap-6"
                >
                  {/* Node */}
                  <div className="relative z-10 flex-shrink-0">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.15 + 0.3, type: 'spring' }}
                      className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
                      style={{
                        background: severityStyle.bgColor,
                        border: `2px solid ${severityStyle.borderColor}`,
                        boxShadow: `0 0 15px ${severityStyle.borderColor}`,
                      }}
                    >
                      {tacticIcon}
                    </motion.div>

                    {/* Connector */}
                    {!isLast && (
                      <div 
                        className="absolute left-1/2 -translate-x-1/2 top-12 w-0.5 h-20"
                        style={{
                          background: `linear-gradient(to bottom, ${severityStyle.color}, rgba(45, 55, 72, 0.5))`,
                        }}
                      />
                    )}
                  </div>

                  {/* Card */}
                  <motion.div
                    whileHover={{ scale: 1.02, x: 10 }}
                    onClick={() => onAlertClick?.(step.alert)}
                    className="soc-card-interactive flex-1 cursor-pointer"
                    style={{
                      borderColor: severityStyle.borderColor,
                    }}
                  >
                    {/* Step Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: index * 0.15 + 0.4 }}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                          style={{
                            background: severityStyle.bgColor,
                            color: severityStyle.color,
                          }}
                        >
                          {step.stepNumber}
                        </motion.span>
                        <div>
                          <h3 className="text-base font-semibold text-white">
                            {step.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span 
                              className="text-xs font-mono"
                              style={{ color: severityStyle.color }}
                            >
                              {step.technique}
                            </span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-gray-400">{step.tactic}</span>
                          </div>
                        </div>
                      </div>

                      <span className="text-xs text-gray-500">
                        {new Date(step.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    {/* Description */}
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.15 + 0.5 }}
                      className="text-sm text-gray-300 mb-4 leading-relaxed"
                    >
                      {step.description}
                    </motion.p>

                    {/* Explanation Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.15 + 0.6 }}
                        className="bg-soc-darker rounded-lg p-3"
                      >
                        <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                          What Happened
                        </div>
                        <div className="text-xs text-gray-300 line-clamp-2">
                          {step.alert.explanation?.what || 'N/A'}
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.15 + 0.7 }}
                        className="bg-soc-darker rounded-lg p-3"
                      >
                        <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                          Why Dangerous
                        </div>
                        <div className="text-xs text-gray-300 line-clamp-2">
                          {step.alert.explanation?.why_dangerous || 'N/A'}
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.15 + 0.8 }}
                        className="bg-soc-darker rounded-lg p-3"
                      >
                        <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                          Attacker Goal
                        </div>
                        <div className="text-xs text-gray-300 line-clamp-2">
                          {step.alert.explanation?.attacker_goal || 'N/A'}
                        </div>
                      </motion.div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-soc-border">
                      <div className="flex items-center gap-2">
                        <span 
                          className="severity-badge text-[10px]"
                          style={{
                            background: severityStyle.bgColor,
                            color: severityStyle.color,
                            borderColor: severityStyle.borderColor,
                          }}
                        >
                          {step.severity}
                        </span>
                        <span className="text-xs text-gray-500">
                          Confidence: 
                          <span className="text-white ml-1">{step.alert.confidence.toUpperCase()}</span>
                        </span>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        View Details
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </motion.button>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Summary */}
      {selectedChain && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: storySteps.length * 0.15 + 0.5 }}
          className="soc-card"
        >
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Attack Summary
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">
            {selectedChain.narrative}
          </p>
        </motion.div>
      )}
    </div>
  );
};

// Helper function
function getSeverityBadgeClass(severity: string): string {
  const classes: Record<string, string> = {
    CRITICAL: 'severity-critical',
    HIGH: 'severity-high',
    MEDIUM: 'severity-medium',
    LOW: 'severity-low',
  };
  return classes[severity] || 'severity-info';
}

export default AnalystStoryView;
