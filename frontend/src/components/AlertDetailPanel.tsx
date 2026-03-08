import React from 'react';
import { Alert } from '../types';

interface AlertDetailPanelProps {
  alert: Alert;
  onClose: () => void;
}

const AlertDetailPanel: React.FC<AlertDetailPanelProps> = ({ alert, onClose }) => {
  const getSeverityBadgeClass = (severity: string) => {
    const classes: Record<string, string> = {
      CRITICAL: 'badge-critical',
      HIGH: 'badge-high',
      MEDIUM: 'badge-medium',
      LOW: 'badge-low',
    };
    return classes[severity] || 'badge-info';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-6 animate-fadeIn">
      <div className="bg-apex-surface border border-apex-muted rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-apex-surface border-b border-apex-muted px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{alert.rule_name}</h2>
            <p className="text-sm text-gray-400 mt-1">Alert Details</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Overview */}
          <section>
            <h3 className="text-lg font-semibold text-white mb-3">Overview</h3>
            <div className="bg-apex-darker border border-apex-muted rounded-lg p-4 space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-gray-400">Alert ID:</span>
                  <p className="text-white font-mono">{alert.rule_id}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-400">Timestamp:</span>
                  <p className="text-white">{new Date(alert.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-400">Severity:</span>
                  <p>
                    <span className={`badge ${getSeverityBadgeClass(alert.severity_label)}`}>
                      {alert.severity_label} ({alert.severity}/1000)
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-400">Confidence:</span>
                  <p className="text-white font-semibold">{alert.confidence.toUpperCase()}</p>
                </div>
              </div>
            </div>
          </section>

          {/* MITRE ATT&CK Context */}
          <section>
            <h3 className="text-lg font-semibold text-white mb-3">MITRE ATT&CK Context</h3>
            <div className="bg-apex-darker border border-apex-muted rounded-lg p-4 space-y-3">
              <div>
                <span className="text-sm text-gray-400">Technique:</span>
                <p className="text-apex-cyan font-semibold">
                  {alert.technique_id} - {alert.technique_name}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-400">Tactic:</span>
                <p className="text-white font-semibold">
                  {alert.tactic_id} - {alert.tactic}
                </p>
              </div>
              <a
                href={`https://attack.mitre.org/techniques/${alert.technique_id.replace('.', '/')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-apex-blue hover:text-apex-cyan transition-colors"
              >
                View on MITRE ATT&CK →
              </a>
            </div>
          </section>

          {/* Explanation */}
          <section>
            <h3 className="text-lg font-semibold text-white mb-3">Detailed Explanation</h3>
            <div className="space-y-4">
              <div className="bg-apex-darker border border-apex-muted rounded-lg p-4">
                <h4 className="text-sm font-semibold text-apex-cyan mb-2">What Happened</h4>
                <p className="text-gray-300 text-sm leading-relaxed">{alert.explanation.what}</p>
              </div>

              <div className="bg-apex-darker border border-apex-muted rounded-lg p-4">
                <h4 className="text-sm font-semibold text-apex-red mb-2">Why It's Dangerous</h4>
                <p className="text-gray-300 text-sm leading-relaxed">{alert.explanation.why_dangerous}</p>
              </div>

              <div className="bg-apex-darker border border-apex-muted rounded-lg p-4">
                <h4 className="text-sm font-semibold text-apex-yellow mb-2">Attacker Goal</h4>
                <p className="text-gray-300 text-sm leading-relaxed">{alert.explanation.attacker_goal}</p>
              </div>

              <div className="bg-apex-darker border border-apex-muted rounded-lg p-4">
                <h4 className="text-sm font-semibold text-apex-green mb-2">False Positives</h4>
                <p className="text-gray-300 text-sm leading-relaxed">{alert.explanation.false_positives}</p>
              </div>
            </div>
          </section>

          {/* Remediation */}
          {alert.remediation && (
            <section>
              <h3 className="text-lg font-semibold text-white mb-3">Remediation Steps</h3>
              <div className="space-y-4">
                <div className="bg-apex-darker border border-apex-red rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-apex-red mb-2">🚨 Immediate Actions</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{alert.remediation.immediate}</p>
                </div>

                <div className="bg-apex-darker border border-apex-blue rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-apex-blue mb-2">🔍 Investigation</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{alert.remediation.investigation}</p>
                </div>
              </div>
            </section>
          )}

          {/* Event Details */}
          {alert.raw_event && Object.keys(alert.raw_event).length > 0 && (
            <section>
              <h3 className="text-lg font-semibold text-white mb-3">Event Details</h3>
              <div className="bg-apex-darker border border-apex-muted rounded-lg p-4">
                <pre className="text-xs text-gray-300 overflow-x-auto">
                  {JSON.stringify(alert.raw_event, null, 2)}
                </pre>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-apex-surface border-t border-apex-muted px-6 py-4">
          <div className="text-sm text-gray-400">
            Rule: {alert.rule_id} v1.0
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertDetailPanel;