import React from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  TrendingUp, 
  Shield, 
  Database, 
  Activity,
  ChevronRight,
  Play,
  Eye,
  AlertTriangle
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  timestamp: string;
  technique: string;
  technique_id: string;
  tactic: string;
  severity: string;
  description: string;
  host: string;
  process: string;
  status: 'detected' | 'investigating' | 'mitigated';
}

interface TimelineVisualizationProps {
  events: TimelineEvent[];
  selectedEvent?: string;
  onEventSelect: (eventId: string) => void;
  compact?: boolean;
}

const TACTIC_COLORS = {
  'Reconnaissance': { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  'Resource Development': { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  'Initial Access': { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
  'Execution': { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
  'Persistence': { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  'Privilege Escalation': { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/30' },
  'Defense Evasion': { bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  'Credential Access': { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
  'Discovery': { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' },
  'Lateral Movement': { bg: 'bg-teal-500/10', text: 'text-teal-400', border: 'border-teal-500/30' },
  'Collection': { bg: 'bg-lime-500/10', text: 'text-lime-400', border: 'border-lime-500/30' },
  'Command and Control': { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/30' },
  'Exfiltration': { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  'Impact': { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30' },
};

const getSeverityColor = (severity: string) => {
  const upperSeverity = severity.toUpperCase();
  if (upperSeverity.includes('CRIT')) return 'bg-red-500/20 text-red-400 border-red-500/40';
  if (upperSeverity.includes('HIGH')) return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
  if (upperSeverity.includes('MED')) return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40';
  if (upperSeverity.includes('LOW')) return 'bg-green-500/20 text-green-400 border-green-500/40';
  return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'detected': return <AlertTriangle className="w-4 h-4 text-orange-400" />;
    case 'investigating': return <Eye className="w-4 h-4 text-cyan-400" />;
    case 'mitigated': return <Shield className="w-4 h-4 text-green-400" />;
    default: return <Activity className="w-4 h-4 text-gray-400" />;
  }
};

export const TimelineVisualization: React.FC<TimelineVisualizationProps> = ({
  events,
  selectedEvent,
  onEventSelect,
  compact = false
}) => {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getTacticColor = (tactic: string) => {
    return TACTIC_COLORS[tactic as keyof typeof TACTIC_COLORS] || 
           { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/30' };
  };

  if (events.length === 0) {
    return (
      <div className="soc-card text-center py-12">
        <div className="text-6xl mb-4">⏳</div>
        <h3 className="text-lg font-semibold text-white mb-2">No Attack Chain Data</h3>
        <p className="text-gray-400">No correlated attack events found</p>
      </div>
    );
  }

  return (
    <div className="soc-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-semibold text-white">Attack Timeline</h3>
          <span className="text-xs text-gray-400">({events.length} events)</span>
        </div>
        
        {!compact && (
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Play className="w-4 h-4" />
            <span>Live attack progression</span>
          </div>
        )}
      </div>

      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-gradient-to-b from-cyan-500 to-purple-500 opacity-50"></div>
        
        <div className="space-y-6">
          {events.map((event, index) => {
            const tacticColor = getTacticColor(event.tactic);
            const isSelected = selectedEvent === event.id;
            
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => onEventSelect(event.id)}
                className={`relative pl-16 group cursor-pointer ${
                  isSelected ? 'bg-soc-darker/70 border-l-2 border-cyan-500/50' : 'hover:bg-soc-darker/50'
                } transition-all rounded-lg p-4`}
              >
                {/* Timeline Node */}
                <div className="absolute left-4 top-6 w-4 h-4 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 shadow-lg border-2 border-soc-surface">
                  <div className={`absolute -inset-1 rounded-full ${tacticColor.bg} animate-ping opacity-20`}></div>
                </div>

                {/* Event Content */}
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs text-gray-400 font-mono">{formatTime(event.timestamp)}</span>
                      <div className={`px-2 py-1 rounded-lg border ${tacticColor.bg} ${tacticColor.border} ${tacticColor.text} text-xs font-medium`}>
                        {event.tactic}
                      </div>
                      <div className={`px-2 py-1 rounded-lg border ${getSeverityColor(event.severity)} text-xs font-medium`}>
                        {event.severity}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        <TrendingUp className="w-3 h-3" />
                        <span>{event.technique_id}</span>
                      </div>
                    </div>
                    
                    <h4 className="text-white font-semibold mb-1">{event.technique}</h4>
                    <p className="text-gray-300 text-sm mb-3">{event.description}</p>
                    
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <Database className="w-3 h-3" />
                        <span>{event.host}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Activity className="w-3 h-3" />
                        <span className="font-mono">{event.process}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(event.status)}
                        <span className="capitalize">{event.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Selection Indicator */}
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ChevronRight className="w-4 h-4 text-cyan-400" />
                  </div>
                </div>

                {/* Connection Line (except for last item) */}
                {index < events.length - 1 && (
                  <div className="absolute left-6 top-16 w-8 h-0.5 bg-gradient-to-r from-cyan-500/50 to-transparent"></div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      {!compact && (
        <div className="mt-6 flex items-center justify-center gap-6 text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500"></div>
            <span>Attack Progression</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3 h-3 text-orange-400" />
            <span>Detected</span>
          </div>
          <div className="flex items-center gap-2">
            <Eye className="w-3 h-3 text-cyan-400" />
            <span>Investigating</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-3 h-3 text-green-400" />
            <span>Mitigated</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimelineVisualization;