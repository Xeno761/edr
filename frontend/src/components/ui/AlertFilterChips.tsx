import React from 'react';
import { motion } from 'framer-motion';
import { X, Filter, Shield, Users } from 'lucide-react';

interface FilterChip {
  id: string;
  label: string;
  value: string;
  type: 'severity' | 'tactic' | 'time' | 'technique';
  color: string;
}

interface AlertFilterChipsProps {
  filters: FilterChip[];
  onRemoveFilter: (filterId: string) => void;
  onClearAll: () => void;
  availableSeverities: string[];
  availableTactics: string[];
  onAddFilter: (type: FilterChip['type'], value: string) => void;
}

export const AlertFilterChips: React.FC<AlertFilterChipsProps> = ({
  filters,
  onRemoveFilter,
  onClearAll,
  availableSeverities,
  availableTactics,
  onAddFilter
}) => {
  const getSeverityColor = (severity: string) => {
    const upperSeverity = severity.toUpperCase();
    if (upperSeverity.includes('CRIT')) return 'bg-red-500/10 text-red-400 border-red-500/30';
    if (upperSeverity.includes('HIGH')) return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
    if (upperSeverity.includes('MED')) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
    if (upperSeverity.includes('LOW')) return 'bg-green-500/10 text-green-400 border-green-500/30';
    return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
  };

  const getTacticColor = (tactic: string) => {
    const tacticColors: Record<string, string> = {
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
    return tacticColors[tactic] || 'bg-gray-500/10 text-gray-400 border-gray-500/30';
  };

  const getChipColor = (filter: FilterChip) => {
    if (filter.type === 'severity') {
      return getSeverityColor(filter.value);
    } else if (filter.type === 'tactic') {
      return getTacticColor(filter.value);
    }
    return 'bg-soc-darker text-gray-300 border-soc-border';
  };

  return (
    <div className="soc-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-cyan-400" />
          <span className="text-sm font-medium text-white">Active Filters</span>
          {filters.length > 0 && (
            <span className="text-xs text-gray-400">({filters.length})</span>
          )}
        </div>
        
        {filters.length > 0 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClearAll}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-soc-darker border border-soc-border transition-colors"
          >
            Clear All
          </motion.button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.length === 0 ? (
          <div className="text-xs text-gray-500 italic">No filters applied</div>
        ) : (
          filters.map((filter) => (
            <motion.div
              key={filter.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${getChipColor(filter)} transition-all hover:shadow-lg`}
            >
              <div className={`w-3 h-3 rounded-full ${getChipColor(filter).split(' ')[0]}`}></div>
              <span className="text-xs font-medium">{filter.label}</span>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => onRemoveFilter(filter.id)}
                className="w-5 h-5 rounded-full hover:bg-black/20 flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3" />
              </motion.button>
            </motion.div>
          ))
        )}
      </div>

      {/* Quick Filter Actions */}
      {filters.length === 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <span>Quick filters:</span>
          </div>
          
          {/* Severity Quick Filters */}
          <div className="flex flex-wrap gap-1">
            {availableSeverities.map((severity) => (
              <motion.button
                key={severity}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onAddFilter('severity', severity)}
                className={`px-2 py-1 rounded text-xs font-medium border transition-all ${
                  getSeverityColor(severity)
                } hover:shadow-lg`}
              >
                <Shield className="w-3 h-3 inline mr-1" />
                {severity}
              </motion.button>
            ))}
          </div>

          {/* Tactic Quick Filters */}
          <div className="flex flex-wrap gap-1">
            {availableTactics.slice(0, 3).map((tactic) => (
              <motion.button
                key={tactic}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onAddFilter('tactic', tactic)}
                className={`px-2 py-1 rounded text-xs font-medium border transition-all ${
                  getTacticColor(tactic)
                } hover:shadow-lg`}
              >
                <Users className="w-3 h-3 inline mr-1" />
                {tactic}
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertFilterChips;