import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from '../services/api';
import { MatrixData } from '../types';

interface AttackMatrixProps {
  fullScreen?: boolean;
}

const TACTIC_COLORS: Record<string, string> = {
  'Initial Access': '#ff2d55',
  'Execution': '#ff9500',
  'Persistence': '#ffcc00',
  'Privilege Escalation': '#30d158',
  'Defense Evasion': '#64d2ff',
  'Credential Access': '#5e5ce6',
  'Discovery': '#bf5af2',
  'Lateral Movement': '#ff375f',
  'Collection': '#ff9f0a',
  'Command and Control': '#32d74b',
  'Exfiltration': '#ff453a',
  'Impact': '#ff6961',
  'Reconnaissance': '#ac8e68',
  'Resource Development': '#8e8e93',
};

const AttackMatrix: React.FC<AttackMatrixProps> = ({ fullScreen = false }) => {
  const [matrixData, setMatrixData] = useState<MatrixData>({});
  const [tactics, setTactics] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredCell, setHoveredCell] = useState<{ tactic: string; technique: string; count: number } | null>(null);
  const [selectedTactic, setSelectedTactic] = useState<string | null>(null);

  useEffect(() => {
    loadMatrix();
  }, []);

  const loadMatrix = async () => {
    try {
      setLoading(true);
      const data = await apiService.getAttackMatrix();
      setMatrixData(data.matrix);
      setTactics(data.tactics);
    } catch (error) {
      console.error('Error loading matrix:', error);
    } finally {
      setLoading(false);
    }
  };

  const getHeatColor = useMemo(() => {
    return (count: number): string => {
      if (count >= 10) return 'rgba(255, 45, 85, 1)';
      if (count >= 5) return 'rgba(255, 149, 0, 1)';
      if (count >= 3) return 'rgba(255, 204, 0, 1)';
      if (count >= 1) return 'rgba(48, 209, 88, 0.7)';
      return 'rgba(45, 55, 72, 0.5)';
    };
  }, []);

  const getHeatIntensity = (count: number): number => {
    if (count >= 10) return 1;
    if (count >= 5) return 0.8;
    if (count >= 3) return 0.6;
    if (count >= 1) return 0.4;
    return 0.2;
  };

  const filteredTactics = selectedTactic 
    ? tactics.filter(t => t === selectedTactic)
    : tactics;

  const totalDetections = useMemo(() => {
    let total = 0;
    Object.values(matrixData).forEach(techniques => {
      techniques.forEach(tech => {
        total += tech.count;
      });
    });
    return total;
  }, [matrixData]);

  const techniqueCounts = useMemo(() => {
    let counts: Record<string, number> = {};
    Object.values(matrixData).forEach(techniques => {
      techniques.forEach(tech => {
        counts[tech.technique_id] = (counts[tech.technique_id] || 0) + tech.count;
      });
    });
    return counts;
  }, [matrixData]);

  if (loading) {
    return (
      <div className={`soc-card ${fullScreen ? 'h-full' : ''} flex items-center justify-center`}>
        <div className="text-center">
          <div className="spinner-soc mx-auto mb-4"></div>
          <p className="text-gray-400">Loading ATT&CK Matrix...</p>
        </div>
      </div>
    );
  }

  if (tactics.length === 0) {
    return (
      <div className={`soc-card ${fullScreen ? 'h-full' : ''} text-center py-16`}>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6"
        >
          <div className="text-7xl">🎯</div>
        </motion.div>
        <motion.h3
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-2xl font-semibold text-white mb-3"
        >
          No MITRE ATT&CK Techniques Detected
        </motion.h3>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-gray-400 max-w-md mx-auto"
        >
          Run attack simulations to populate the MITRE ATT&CK technique coverage matrix.
        </motion.p>
      </div>
    );
  }

  return (
    <div className={`soc-card ${fullScreen ? 'h-full overflow-auto' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </span>
            MITRE ATT&CK Matrix
          </h2>
          <p className="text-sm text-gray-400 mt-1">Technique coverage heatmap</p>
        </div>

        <div className="flex items-center gap-6">
          {/* Stats */}
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{totalDetections}</div>
              <div className="text-xs text-gray-500">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-400">{tactics.length}</div>
              <div className="text-xs text-gray-500">Tactics</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">
                {Object.keys(techniqueCounts).length}
              </div>
              <div className="text-xs text-gray-500">Techniques</div>
            </div>
          </div>

          {/* Filter */}
          <select
            value={selectedTactic || ''}
            onChange={(e) => setSelectedTactic(e.target.value || null)}
            className="select-soc w-48"
          >
            <option value="">All Tactics</option>
            {tactics.map((tactic) => (
              <option key={tactic} value={tactic}>{tactic}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 mb-6 text-sm">
        <span className="text-gray-400">Heat Legend:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#ff2d55]"></div>
          <span className="text-gray-300">Critical (10+)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#ff9500]"></div>
          <span className="text-gray-300">High (5-9)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#ffcc00]"></div>
          <span className="text-gray-300">Medium (3-4)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#30d158] opacity-70"></div>
          <span className="text-gray-300">Low (1-2)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#2d3748] opacity-50"></div>
          <span className="text-gray-300">None</span>
        </div>
      </div>

      {/* Matrix Grid */}
      <div className="overflow-x-auto pb-4">
        <div className="min-w-max">
          <div className="flex gap-3">
            {filteredTactics.map((tactic, tacticIndex) => {
              const tacticColor = TACTIC_COLORS[tactic] || '#06b6d4';
              const techniques = matrixData[tactic] || [];
              
              return (
                <motion.div
                  key={tactic}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: tacticIndex * 0.05 }}
                  className="flex-shrink-0 w-44"
                >
                  {/* Tactic Header */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="rounded-t-xl p-3 text-center cursor-pointer transition-all"
                    style={{
                      background: `linear-gradient(135deg, ${tacticColor}22, ${tacticColor}11)`,
                      borderBottom: `2px solid ${tacticColor}`,
                    }}
                  >
                    <h3 
                      className="text-sm font-semibold"
                      style={{ color: tacticColor }}
                    >
                      {tactic}
                    </h3>
                    <div className="text-xs text-gray-500 mt-1">
                      {techniques.length} techniques
                    </div>
                  </motion.div>

                  {/* Techniques */}
                  <div className="space-y-2 mt-2">
                    {techniques.length > 0 ? (
                      techniques.map((technique, index) => {
                        const count = technique.count;
                        const color = getHeatColor(count);
                        const intensity = getHeatIntensity(count);
                        
                        return (
                          <motion.div
                            key={technique.technique_id}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: (tacticIndex * 0.05) + (index * 0.02) }}
                            whileHover={{ scale: 1.05, zIndex: 10 }}
                            onMouseEnter={() => setHoveredCell({
                              tactic,
                              technique: technique.technique_name,
                              count,
                            })}
                            onMouseLeave={() => setHoveredCell(null)}
                            className="heatmap-cell relative group"
                            style={{
                              background: color,
                              opacity: intensity,
                            }}
                          >
                            {/* Content */}
                            <div className="relative z-10">
                              <div className="font-mono text-[10px] font-semibold text-white mb-0.5">
                                {technique.technique_id}
                              </div>
                              <div className="text-[9px] text-white/80 truncate">
                                {technique.technique_name}
                              </div>
                              <div className="text-xs font-bold text-white mt-1">
                                {count}
                              </div>
                            </div>

                            {/* Tooltip */}
                            <div className="absolute -top-12 left-1/2 -translate-x-1/2 
                              bg-soc-card border border-soc-border rounded-lg px-3 py-2 
                              opacity-0 group-hover:opacity-100 transition-opacity z-20
                              pointer-events-none min-w-[180px] shadow-xl">
                              <div className="text-xs font-semibold text-white mb-1">
                                {technique.technique_name}
                              </div>
                              <div className="text-[10px] text-gray-400">
                                {technique.technique_id}
                              </div>
                              <div className="text-[10px] mt-1">
                                <span className="text-gray-400">Detections: </span>
                                <span className="text-cyan-400 font-semibold">{count}</span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    ) : (
                      <div className="text-center py-8 text-gray-500 text-xs">
                        No techniques detected
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hover Info */}
      <AnimatePresence>
        {hoveredCell && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-4 right-4 glass-panel px-4 py-3 rounded-xl"
          >
            <div className="text-sm">
              <span className="text-gray-400">Hovering: </span>
              <span className="text-white font-semibold">{hoveredCell.technique}</span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {hoveredCell.tactic} • {hoveredCell.count} detection{hoveredCell.count !== 1 ? 's' : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Refresh Button */}
      <div className="mt-6 text-center">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={loadMatrix}
          className="btn-soc btn-secondary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh Matrix
        </motion.button>
      </div>
    </div>
  );
};

export default AttackMatrix;
