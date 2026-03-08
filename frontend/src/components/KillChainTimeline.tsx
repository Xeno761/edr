import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AttackChain } from '../types';
import { Clock, Target, Shield, AlertTriangle, Activity, ChevronRight, Info } from 'lucide-react';

interface KillChainTimelineProps {
  attackChains: AttackChain[];
}

// ATT&CK Framework ordered tactics
const TACTIC_ORDER = [
  'Initial Access',
  'Execution', 
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact'
];

// Color mapping for tactics (consistent with MITRE ATT&CK)
const TACTIC_COLORS: Record<string, { bg: string; border: string; label: string }> = {
  'Initial Access': { bg: '#dc2626', border: '#ef4444', label: 'Initial Access' },
  'Execution': { bg: '#ea580c', border: '#f97316', label: 'Execution' },
  'Persistence': { bg: '#ca8a04', border: '#eab308', label: 'Persistence' },
  'Privilege Escalation': { bg: '#16a34a', border: '#22c55e', label: 'Priv Esc' },
  'Defense Evasion': { bg: '#0891b2', border: '#06b6d4', label: 'Defense Evasion' },
  'Credential Access': { bg: '#7c3aed', border: '#8b5cf6', label: 'Cred Access' },
  'Discovery': { bg: '#db2777', border: '#ec4899', label: 'Discovery' },
  'Lateral Movement': { bg: '#e11d48', border: '#f43f5e', label: 'Lateral Move' },
  'Collection': { bg: '#d97706', border: '#f59e0b', label: 'Collection' },
  'Command and Control': { bg: '#0d9488', border: '#14b8a6', label: 'C2' },
  'Exfiltration': { bg: '#4f46e5', border: '#6366f1', label: 'Exfiltration' },
  'Impact': { bg: '#991b1b', border: '#b91c1c', label: 'Impact' },
};

const KillChainTimeline: React.FC<KillChainTimelineProps> = ({ attackChains }) => {
  const getTacticColor = (tactic: string) => {
    return TACTIC_COLORS[tactic] || { bg: '#6b7280', border: '#9ca3af', label: tactic };
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-500 text-white';
      case 'HIGH': return 'bg-orange-500 text-white';
      case 'MEDIUM': return 'bg-yellow-500 text-black';
      case 'LOW': return 'bg-green-500 text-white';
      default: return 'bg-blue-500 text-white';
    }
  };

  const formatDuration = (start: string, end: string) => {
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    const durationMs = endTime - startTime;
    
    if (durationMs < 60000) return 'Less than 1 minute';
    if (durationMs < 3600000) return `${Math.floor(durationMs / 60000)} minutes`;
    if (durationMs < 86400000) return `${Math.floor(durationMs / 3600000)} hours`;
    return `${Math.floor(durationMs / 86400000)} days`;
  };

  if (attackChains.length === 0) {
    return (
      <div className="soc-card text-center py-20">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6"
        >
          <div className="w-24 h-24 mx-auto rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)' }}
          >
            <Shield className="w-12 h-12 text-white" />
          </div>
        </motion.div>
        
        <motion.h3
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-2xl font-bold mb-3"
          style={{ color: 'var(--text-primary)' }}
        >
          No Attack Chains Detected
        </motion.h3>
        
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="max-w-md mx-auto mb-6"
          style={{ color: 'var(--text-secondary)' }}
        >
          Attack chains appear when multiple related attack techniques are detected together, 
          indicating a coordinated attack attempt.
        </motion.p>

        {/* Show reference timeline */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="max-w-2xl mx-auto p-4 rounded-lg border"
          style={{ background: 'var(--soc-bg-tertiary)', borderColor: 'var(--soc-border)' }}
        >
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Info className="w-4 h-4" />
            MITRE ATT&CK Kill Chain Reference
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {TACTIC_ORDER.map((tactic, idx) => {
              const color = getTacticColor(tactic);
              return (
                <div
                  key={tactic}
                  className="px-2 py-1 rounded text-xs font-medium text-white"
                  style={{ backgroundColor: color.bg }}
                >
                  {idx + 1}. {color.label}
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Attack Timeline
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {attackChains.length} attack chain{attackChains.length !== 1 ? 's' : ''} detected
          </p>
        </div>
        
        {/* Legend */}
        <div className="hidden lg:flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
            <span className="w-3 h-3 rounded-full bg-red-500"></span> Critical
          </span>
          <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
            <span className="w-3 h-3 rounded-full bg-orange-500"></span> High
          </span>
          <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
            <span className="w-3 h-3 rounded-full bg-yellow-500"></span> Medium
          </span>
        </div>
      </div>

      <AnimatePresence>
        {attackChains.map((chain, chainIndex) => {
          // Calculate progress through kill chain
          const chainTactics = chain.tactics || [];
          const endIdx = chainTactics.length > 0 
            ? TACTIC_ORDER.indexOf(chainTactics[chainTactics.length - 1]) 
            : 0;
          const progressPercent = Math.max(0, Math.min(100, ((endIdx + 1) / TACTIC_ORDER.length) * 100));

          return (
            <motion.div
              key={chain.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: chainIndex * 0.1 }}
              className="soc-card"
            >
              {/* Attack Chain Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b"
                style={{ borderColor: 'var(--soc-border)' }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ 
                      background: `linear-gradient(135deg, ${getTacticColor(chainTactics[0] || 'Impact').bg} 0%, ${getTacticColor(chainTactics[chainTactics.length-1] || 'Initial Access').bg} 100%)`
                    }}
                  >
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                      Attack Chain #{chain.id}
                    </h3>
                    <div className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(chain.start_time, chain.end_time)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-3 h-3" />
                        {chain.event_count} events
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className={`px-3 py-1.5 rounded-lg font-semibold text-sm ${getSeverityColor(chain.severity_label)}`}>
                    {chain.severity_label}
                  </div>
                  <div className="text-right">
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Confidence</div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {chain.confidence.toUpperCase()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Bar Through Kill Chain */}
              <div className="mb-6">
                <div className="flex items-center justify-between text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                  <span>Attack Progress</span>
                  <span>{Math.round(progressPercent)}% of kill chain</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden" style={{ background: 'var(--soc-bg-primary)' }}>
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="h-full rounded-full"
                    style={{ 
                      background: `linear-gradient(90deg, #06b6d4, #8b5cf6, #ec4899)` 
                    }}
                  />
                </div>
                
                {/* Tactic markers */}
                <div className="flex justify-between mt-2">
                  {['Start', '25%', '50%', '75%', '100%'].map((marker) => (
                    <span key={marker} className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {marker}
                    </span>
                  ))}
                </div>
              </div>

              {/* Attack Steps Timeline */}
              <div className="mb-6">
                <h4 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                  <AlertTriangle className="w-4 h-4" />
                  Attack Steps
                </h4>
                
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute top-6 left-4 right-4 h-1 rounded" 
                    style={{ background: 'var(--soc-border)' }}
                  />
                  
                  {/* Steps */}
                  <div className="flex items-center justify-between relative">
                    {chainTactics.map((tactic, idx) => {
                      const color = getTacticColor(tactic);
                      
                      return (
                        <motion.div
                          key={`${chain.id}-${tactic}-${idx}`}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.3 + (idx * 0.1) }}
                          className="relative flex flex-col items-center z-10"
                        >
                          {/* Step circle */}
                          <motion.div
                            whileHover={{ scale: 1.15 }}
                            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg cursor-pointer"
                            style={{ 
                              backgroundColor: color.bg,
                              border: `3px solid ${color.border}`,
                              boxShadow: `0 0 15px ${color.bg}50`
                            }}
                          >
                            {idx + 1}
                          </motion.div>
                          
                          {/* Tactic label */}
                          <div className="mt-2 text-center max-w-[80px]">
                            <div className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                              {color.label}
                            </div>
                            {chain.techniques && chain.techniques[idx] && (
                              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                {chain.techniques[idx]}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Attack Narrative */}
              <div className="rounded-lg p-4"
                style={{ 
                  background: 'var(--soc-bg-primary)',
                  border: '1px solid var(--soc-border)'
                }}
              >
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Shield className="w-4 h-4 text-purple-400" />
                  What Happened
                </h4>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {chain.narrative || 'No narrative available for this attack chain.'}
                </p>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t"
                style={{ borderColor: 'var(--soc-border)' }}
              >
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {new Date(chain.start_time).toLocaleString()} → {new Date(chain.end_time).toLocaleString()}
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-1 text-sm font-medium"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  View Full Details
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default KillChainTimeline;
