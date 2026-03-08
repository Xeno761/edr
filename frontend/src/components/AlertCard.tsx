import React from 'react';
import { motion } from 'framer-motion';
import { Alert } from '../types';

interface AlertCardProps {
  alert: Alert;
  onClick: () => void;
  compact?: boolean;
}

const SEVERITY_CONFIG: Record<string, { 
  color: string; 
  bgColor: string; 
  borderColor: string;
  hoverBorder: string;
}> = {
  CRITICAL: { 
    color: '#f85149', 
    bgColor: 'rgba(248, 81, 73, 0.1)', 
    borderColor: 'rgba(248, 81, 73, 0.3)',
    hoverBorder: '#f85149',
  },
  HIGH: { 
    color: '#f0883e', 
    bgColor: 'rgba(240, 136, 62, 0.1)', 
    borderColor: 'rgba(240, 136, 62, 0.3)',
    hoverBorder: '#f0883e',
  },
  MEDIUM: { 
    color: '#d29922', 
    bgColor: 'rgba(210, 153, 34, 0.1)', 
    borderColor: 'rgba(210, 153, 34, 0.3)',
    hoverBorder: '#d29922',
  },
  LOW: { 
    color: '#3fb950', 
    bgColor: 'rgba(63, 185, 80, 0.1)', 
    borderColor: 'rgba(63, 185, 80, 0.3)',
    hoverBorder: '#3fb950',
  },
  INFO: { 
    color: '#58a6ff', 
    bgColor: 'rgba(88, 166, 255, 0.1)', 
    borderColor: 'rgba(88, 166, 255, 0.3)',
    hoverBorder: '#58a6ff',
  },
};

const AlertCard: React.FC<AlertCardProps> = ({ alert, onClick, compact = false }) => {
  const severity = SEVERITY_CONFIG[alert.severity_label] || SEVERITY_CONFIG.INFO;

  if (compact) {
    return (
      <motion.div
        whileHover={{ backgroundColor: 'rgba(33, 38, 45, 0.8)' }}
        onClick={onClick}
        className="soc-card p-3 cursor-pointer"
        style={{
          borderLeft: `3px solid ${severity.color}`,
          paddingLeft: '13px',
        }}
      >
        <div className="flex items-center gap-3">
          {/* Technique ID */}
          <div className="flex-shrink-0">
            <span 
              className="mono text-xs font-medium"
              style={{ color: severity.color }}
            >
              {alert.technique_id}
            </span>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span 
                className="text-xs font-medium text-secondary truncate"
                style={{ color: '#8b949e' }}
              >
                {alert.tactic}
              </span>
              <span className="text-muted">•</span>
              <span className="text-xs text-primary truncate" style={{ color: '#e6edf3' }}>
                {alert.rule_name}
              </span>
            </div>
          </div>

          {/* Time */}
          <div className="flex-shrink-0">
            <span className="text-xs text-muted" style={{ color: '#6e7681' }}>
              {new Date(alert.timestamp).toLocaleTimeString()}
            </span>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.005 }}
      onClick={onClick}
      className="soc-card cursor-pointer"
      style={{ borderLeft: `3px solid ${severity.color}` }}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-sm font-semibold text-primary" style={{ color: '#e6edf3' }}>
              {alert.rule_name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span 
                className="mono text-xs font-medium"
                style={{ color: severity.color }}
              >
                {alert.technique_id}
              </span>
              <span className="text-muted" style={{ color: '#6e7681' }}>—</span>
              <span className="text-xs text-secondary" style={{ color: '#8b949e' }}>
                {alert.technique_name}
              </span>
            </div>
          </div>
        </div>
        
        <span
          className="severity-badge"
          style={{
            background: severity.bgColor,
            color: severity.color,
            borderColor: severity.borderColor,
          }}
        >
          {alert.severity_label}
        </span>
      </div>

      {/* Meta Row */}
      <div className="flex items-center gap-4 text-xs mb-3">
        <div className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-accent" style={{ color: '#58a6ff' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span className="text-accent font-medium" style={{ color: '#58a6ff' }}>{alert.tactic}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-muted" style={{ color: '#6e7681' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-muted" style={{ color: '#6e7681' }}>
            {new Date(alert.timestamp).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Explanation */}
      <div 
        className="border rounded p-3 mb-3"
        style={{ 
          backgroundColor: 'rgba(13, 17, 23, 0.5)', 
          borderColor: '#21262d' 
        }}
      >
        <p className="text-xs text-secondary mb-1.5" style={{ color: '#8b949e' }}>
          <span className="font-semibold text-primary" style={{ color: '#e6edf3' }}>What:</span> {alert.explanation.what}
        </p>
        <p className="text-xs text-secondary" style={{ color: '#8b949e' }}>
          <span className="font-semibold text-primary" style={{ color: '#e6edf3' }}>Why:</span> {alert.explanation.why_dangerous}
        </p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid #21262d' }}>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-muted" style={{ color: '#6e7681' }}>
            Confidence: 
            <span className={`ml-1 font-medium ${
              alert.confidence === 'high' ? 'text-low' : 
              alert.confidence === 'medium' ? 'text-medium' : 
              'text-info'
            }`} style={{ 
              color: alert.confidence === 'high' ? '#3fb950' : 
                     alert.confidence === 'medium' ? '#d29922' : '#58a6ff' 
            }}>
              {alert.confidence.toUpperCase()}
            </span>
          </span>
        </div>
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="text-xs text-accent hover:underline flex items-center gap-1"
          style={{ color: '#58a6ff' }}
        >
          View Details
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
};

export default AlertCard;
