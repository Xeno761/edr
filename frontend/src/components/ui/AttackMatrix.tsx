import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Eye, 
  EyeOff, 
  Search, 
  Filter,
  Info,
  AlertTriangle,
  Users
} from 'lucide-react';

interface MatrixTechnique {
  id: string;
  name: string;
  count: number;
  tactic: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
}

interface AttackMatrixProps {
  data: MatrixTechnique[];
  fullScreen?: boolean;
  onTechniqueClick?: (technique: MatrixTechnique) => void;
}

const TACTIC_ORDER = [
  'Reconnaissance',
  'Resource Development', 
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
  if (upperSeverity.includes('CRIT')) return { bg: 'bg-red-500', text: 'text-red-400', intensity: 100 };
  if (upperSeverity.includes('HIGH')) return { bg: 'bg-orange-500', text: 'text-orange-400', intensity: 80 };
  if (upperSeverity.includes('MED')) return { bg: 'bg-yellow-500', text: 'text-yellow-400', intensity: 60 };
  if (upperSeverity.includes('LOW')) return { bg: 'bg-green-500', text: 'text-green-400', intensity: 40 };
  return { bg: 'bg-blue-500', text: 'text-blue-400', intensity: 20 };
};

export const AttackMatrix: React.FC<AttackMatrixProps> = ({
  data,
  fullScreen = false,
  onTechniqueClick
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showDescriptions, setShowDescriptions] = useState(false);
  const [selectedTactic, setSelectedTactic] = useState<string | null>(null);

  const filteredData = useMemo(() => {
    let filtered = data;
    
    if (searchQuery) {
      filtered = filtered.filter(tech => 
        tech.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tech.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tech.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (selectedTactic) {
      filtered = filtered.filter(tech => tech.tactic === selectedTactic);
    }
    
    return filtered;
  }, [data, searchQuery, selectedTactic]);

  const groupedData = useMemo(() => {
    const grouped = TACTIC_ORDER.reduce((acc, tactic) => {
      acc[tactic] = filteredData.filter(tech => tech.tactic === tactic);
      return acc;
    }, {} as Record<string, MatrixTechnique[]>);
    return grouped;
  }, [filteredData]);

  const getHeatColor = (count: number) => {
    if (count === 0) return 'bg-soc-border';
    return `bg-red-500/10 border border-red-500/30`;
  };

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const containerClass = fullScreen 
    ? "soc-card h-[calc(100vh-200px)] overflow-auto"
    : "soc-card";

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-semibold text-white">MITRE ATT&CK Matrix</h3>
          <span className="text-xs text-gray-400">({data.length} techniques)</span>
        </div>
        
        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowDescriptions(!showDescriptions)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              showDescriptions 
                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                : 'text-gray-400 hover:text-white hover:bg-soc-darker border-soc-border'
            }`}
          >
            {showDescriptions ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showDescriptions ? 'Hide' : 'Show'} Descriptions
          </motion.button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search techniques..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-soc-darker border border-soc-border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={selectedTactic || ''}
            onChange={(e) => setSelectedTactic(e.target.value || null)}
            className="px-3 py-2 bg-soc-darker border border-soc-border rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50"
          >
            <option value="">All Tactics</option>
            {TACTIC_ORDER.map(tactic => (
              <option key={tactic} value={tactic}>{tactic}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Matrix Grid */}
      <div className="grid gap-4">
        {TACTIC_ORDER.map(tactic => {
          const techniques = groupedData[tactic];
          if (techniques.length === 0 && selectedTactic && selectedTactic !== tactic) {
            return null;
          }

          const tacticColor = TACTIC_COLORS[tactic as keyof typeof TACTIC_COLORS] || 
                             { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/30' };

          return (
            <motion.div
              key={tactic}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border border-soc-border rounded-lg overflow-hidden"
            >
              {/* Tactic Header */}
              <div className={`px-4 py-3 border-b border-soc-border ${tacticColor.bg} ${tacticColor.border}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${tacticColor.bg.replace('/10', '/50')}`}></div>
                    <h4 className={`font-semibold ${tacticColor.text}`}>{tactic}</h4>
                    <span className="text-xs text-gray-400">({techniques.length} techniques)</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Info className="w-3 h-3" />
                    <span>Hover for details</span>
                  </div>
                </div>
              </div>

              {/* Techniques Grid */}
              <div className="p-4">
                {techniques.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    No techniques detected for this tactic
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {techniques.map((tech: MatrixTechnique) => {
                      const severityColor = getSeverityColor(tech.severity);
                      
                      return (
                        <motion.div
                          key={tech.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => onTechniqueClick?.(tech)}
                          className={`group cursor-pointer border ${getHeatColor(tech.count)} rounded-lg p-3 transition-all hover:shadow-lg hover:border-cyan-500/50`}
                        >
                          {/* Technique Header */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium border ${severityColor.bg} ${severityColor.text}`}>
                                {tech.id}
                              </span>
                              <span className="text-xs text-gray-400">({tech.count})</span>
                            </div>
                            {tech.count > 0 && (
                              <AlertTriangle className="w-4 h-4 text-orange-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            )}
                          </div>

                          {/* Technique Name */}
                          <h5 className="text-white font-medium text-sm mb-1 group-hover:text-cyan-400 transition-colors">
                            {tech.name}
                          </h5>

                          {/* Description */}
                          {showDescriptions && (
                            <AnimatePresence>
                              <motion.p
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="text-xs text-gray-400 leading-relaxed"
                              >
                                {tech.description}
                              </motion.p>
                            </AnimatePresence>
                          )}

                          {/* Heat Indicator */}
                          {tech.count > 0 && (
                            <div className="mt-2 flex items-center gap-2">
                              <div className="flex-1 bg-soc-border rounded-full h-2">
                                <div 
                                  className="h-2 bg-gradient-to-r from-cyan-500 to-red-500 rounded-full"
                                  style={{ width: `${Math.min(100, (tech.count / maxCount) * 100)}%` }}
                                ></div>
                              </div>
                              <span className="text-xs text-gray-400 font-mono">{tech.count}</span>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center gap-8 text-xs text-gray-400">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>High Frequency</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <span>Medium Frequency</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span>Low Frequency</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-soc-border"></div>
          <span>No Activity</span>
        </div>
      </div>
    </div>
  );
};

export default AttackMatrix;