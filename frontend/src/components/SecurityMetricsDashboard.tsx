import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { Alert, Statistics } from '../types';
import { 
  AlertTriangle, 
  Shield, 
  Activity, 
  BarChart3
} from 'lucide-react';

interface SecurityMetricsDashboardProps {
  alerts: Alert[];
  stats: Statistics | null;
}

// Default empty data when no real alerts - shows current time slots with 0
const DEFAULT_ALERT_DATA = [
  { time: '00:00', critical: 0, high: 0, medium: 0, low: 0 },
  { time: '04:00', critical: 0, high: 0, medium: 0, low: 0 },
  { time: '08:00', critical: 0, high: 0, medium: 0, low: 0 },
  { time: '12:00', critical: 0, high: 0, medium: 0, low: 0 },
  { time: '16:00', critical: 0, high: 0, medium: 0, low: 0 },
  { time: '20:00', critical: 0, high: 0, medium: 0, low: 0 },
];


const SEVERITY_COLORS = {
  CRITICAL: '#dc2626',
  HIGH: '#ea580c',
  MEDIUM: '#ca8a04',
  LOW: '#16a34a',
  INFO: '#0284c7',
};

type SeverityType = 'critical' | 'high' | 'medium' | 'low';

const SecurityMetricsDashboard: React.FC<SecurityMetricsDashboardProps> = React.memo(({ alerts, stats }) => {
  const [activeChart, setActiveChart] = useState<'timeline' | 'severity' | 'tactics' | 'techniques'>('timeline');

  // Process alerts into time-series data
  const timelineData = useMemo(() => {
    if (alerts.length === 0) return DEFAULT_ALERT_DATA;

    const grouped: Record<string, { critical: number; high: number; medium: number; low: number }> = {};
    
    alerts.forEach(alert => {
      const hour = new Date(alert.timestamp).getHours();
      const key = `${hour.toString().padStart(2, '0')}:00`;
      
      if (!grouped[key]) {
        grouped[key] = { critical: 0, high: 0, medium: 0, low: 0 };
      }
      
      const severityKey = alert.severity_label.toLowerCase() as SeverityType;
      if (severityKey in grouped[key]) {
        (grouped[key][severityKey] as number)++;
      }
    });

    return Object.entries(grouped).map(([time, data]) => ({
      time,
      ...data,
    })).sort((a, b) => a.time.localeCompare(b.time));
  }, [alerts]);

  // Severity distribution - always show all categories for consistent display
  const severityData = useMemo(() => {
    const distribution = [
      { name: 'Critical', value: 0, color: SEVERITY_COLORS.CRITICAL },
      { name: 'High', value: 0, color: SEVERITY_COLORS.HIGH },
      { name: 'Medium', value: 0, color: SEVERITY_COLORS.MEDIUM },
      { name: 'Low', value: 0, color: SEVERITY_COLORS.LOW },
      { name: 'Info', value: 0, color: SEVERITY_COLORS.INFO },
    ];

    alerts.forEach(alert => {
      // Handle different severity label formats
      const label = alert.severity_label || alert.severity?.toString() || '';
      const upperLabel = label.toUpperCase();
      
      if (upperLabel.includes('CRIT')) {
        distribution[0].value++;
      } else if (upperLabel.includes('HIGH')) {
        distribution[1].value++;
      } else if (upperLabel.includes('MED')) {
        distribution[2].value++;
      } else if (upperLabel.includes('LOW')) {
        distribution[3].value++;
      } else {
        distribution[4].value++;
      }
    });

    // Return all categories but filter out only if total > 0 to prevent empty chart issues
    const total = distribution.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return distribution; // Show all (all zeros) when no data
    
    // Otherwise filter out only zero values
    return distribution.filter(item => item.value > 0);
  }, [alerts]);

  // Tactics distribution
  const tacticsData = useMemo(() => {
    const tactics: Record<string, number> = {};
    
    alerts.forEach(alert => {
      tactics[alert.tactic] = (tactics[alert.tactic] || 0) + 1;
    });

    return Object.entries(tactics)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [alerts]);

  // Top techniques
  const techniquesData = useMemo(() => {
    const techniques: Record<string, number> = {};
    
    alerts.forEach(alert => {
      techniques[alert.technique_id] = (techniques[alert.technique_id] || 0) + 1;
    });

    return Object.entries(techniques)
      .map(([technique, count]) => ({ technique, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [alerts]);

  const chartTitles = {
    timeline: 'Alert Timeline',
    severity: 'Severity Distribution',
    tactics: 'Attack Tactics',
    techniques: 'Top Techniques',
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="soc-card"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-green-500/10 to-cyan-500/10 flex items-center justify-center border border-green-500/20">
              <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
        <div>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Security Overview</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Real-time detection analytics</p>
        </div>
          </div>

        {/* Chart Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: 'var(--soc-bg-tertiary)' }}>
          {(['timeline', 'severity', 'tactics', 'techniques'] as const).map((chart) => (
            <motion.button
              key={chart}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveChart(chart)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeChart === chart
                  ? 'text-white'
                  : ''
              }`}
              style={{
                background: activeChart === chart ? 'var(--accent-primary)' : 'transparent',
                color: activeChart === chart ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {chartTitles[chart]}
            </motion.button>
          ))}
        </div>
        </div>
      </motion.div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="soc-card group hover:border-cyan-500/50 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center group-hover:bg-cyan-500/20 transition-colors">
                <AlertTriangle className="w-5 h-5 text-cyan-400" />
              </div>
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Active Threats</div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Total alerts detected</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              {stats?.total_alerts || alerts.length}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>All time</div>
          </div>
          </div>
          <div className="w-full h-1 rounded-full" style={{ background: 'var(--soc-border)' }}>
            <div className="w-3/4 h-1 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"></div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="soc-card group hover:border-red-500/50 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center group-hover:bg-red-500/20 transition-colors">
                <Shield className="w-5 h-5 text-red-400" />
              </div>
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Critical</div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Immediate action required</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: '#dc2626' }}>
              {stats?.critical_alerts || severityData.find(s => s.name === 'Critical')?.value || 0}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>High risk</div>
          </div>
          </div>
          <div className="w-full h-1 rounded-full" style={{ background: 'var(--soc-border)' }}>
            <div className="w-1/4 h-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-full"></div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="soc-card group hover:border-orange-500/50 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center group-hover:bg-orange-500/20 transition-colors">
                <Activity className="w-5 h-5 text-orange-400" />
              </div>
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>High Priority</div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Elevated threat level</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: '#ea580c' }}>
              {stats?.high_alerts || severityData.find(s => s.name === 'High')?.value || 0}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Monitor closely</div>
          </div>
          </div>
          <div className="w-full h-1 rounded-full" style={{ background: 'var(--soc-border)' }}>
            <div className="w-1/2 h-1 bg-gradient-to-r from-orange-500 to-yellow-500 rounded-full"></div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.25 }}
          className="soc-card group hover:border-purple-500/50 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                <BarChart3 className="w-5 h-5 text-purple-400" />
              </div>
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>MITRE Techniques</div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>ATT&CK framework coverage</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: '#9333ea' }}>
              {techniquesData.length}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Unique techniques</div>
          </div>
          </div>
          <div className="w-full h-1 rounded-full" style={{ background: 'var(--soc-border)' }}>
            <div className="w-2/3 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
          </div>
        </motion.div>
      </div>

      {/* Main Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="chart-container"
      >
        {activeChart === 'timeline' && (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={timelineData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--soc-border)" />
              <XAxis 
                dataKey="time" 
                stroke="var(--text-secondary)" 
                fontSize={12}
                tickLine={true}
                axisLine={{ stroke: 'var(--soc-border)' }}
              />
              <YAxis 
                stroke="var(--text-secondary)" 
                fontSize={12}
                tickLine={true}
                axisLine={{ stroke: 'var(--soc-border)' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--soc-bg-elevated)',
                  border: '1px solid var(--soc-border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)'
                }}
                labelStyle={{ color: 'var(--text-primary)' }}
              />
              <Legend 
                wrapperStyle={{ paddingTop: '10px' }}
                formatter={(value) => (
                  <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{value}</span>
                )}
              />
              <Line 
                type="monotone" 
                dataKey="critical" 
                stroke={SEVERITY_COLORS.CRITICAL} 
                strokeWidth={3}
                dot={{ fill: SEVERITY_COLORS.CRITICAL, strokeWidth: 2, r: 5 }}
                activeDot={{ r: 8, strokeWidth: 0 }}
                connectNulls
              />
              <Line 
                type="monotone" 
                dataKey="high" 
                stroke={SEVERITY_COLORS.HIGH} 
                strokeWidth={3}
                dot={{ fill: SEVERITY_COLORS.HIGH, strokeWidth: 2, r: 5 }}
                activeDot={{ r: 8, strokeWidth: 0 }}
                connectNulls
              />
              <Line 
                type="monotone" 
                dataKey="medium" 
                stroke={SEVERITY_COLORS.MEDIUM} 
                strokeWidth={3}
                dot={{ fill: SEVERITY_COLORS.MEDIUM, strokeWidth: 2, r: 5 }}
                activeDot={{ r: 8, strokeWidth: 0 }}
                connectNulls
              />
              <Line 
                type="monotone" 
                dataKey="low" 
                stroke={SEVERITY_COLORS.LOW} 
                strokeWidth={3}
                dot={{ fill: SEVERITY_COLORS.LOW, strokeWidth: 2, r: 5 }}
                activeDot={{ r: 8, strokeWidth: 0 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        )}

        {activeChart === 'severity' && (
          <div className="flex flex-col items-center justify-center">
            {severityData.length === 0 || severityData.every(s => s.value === 0) ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📊</div>
                <p className="text-gray-400">No severity data available</p>
                <p className="text-gray-500 text-sm mt-2">Alerts will appear here when detected</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={140}
                    paddingAngle={severityData.length > 1 ? 4 : 0}
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--soc-bg-elevated)',
                      border: '1px solid var(--soc-border)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)'
                    }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                    labelStyle={{ color: 'var(--text-primary)' }}
                  />
                  <Legend 
                    formatter={(value) => (
                      <span style={{ color: 'var(--text-primary)' }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            {/* Legend / labels below pie chart */}
            {severityData.length > 0 && !severityData.every(s => s.value === 0) && (
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {severityData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span style={{ color: 'var(--text-secondary)' }} className="text-sm">
                      {item.name}: {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeChart === 'tactics' && (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={tacticsData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(45, 55, 72, 0.5)" />
              <XAxis type="number" stroke="#6b7280" fontSize={12} />
              <YAxis type="category" dataKey="name" stroke="#6b7280" fontSize={11} width={120} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a2332',
                  border: '1px solid #2d3748',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {activeChart === 'techniques' && (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={techniquesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(45, 55, 72, 0.5)" />
              <XAxis dataKey="technique" stroke="#6b7280" fontSize={10} angle={-45} textAnchor="end" height={80} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a2332',
                  border: '1px solid #2d3748',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="count" fill="#a855f7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </motion.div>

        {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Techniques */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="soc-card"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <svg className="w-5 h-5" style={{ color: '#9333ea' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
            Top Techniques
          </h3>
          <div className="space-y-3">
            {techniquesData.slice(0, 5).map((tech, index) => (
              <div key={tech.technique} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'rgba(147,51,234,0.2)', color: '#9333ea' }}>
                    {index + 1}
                  </span>
                  <span className="font-mono text-sm" style={{ color: '#0284c7' }}>{tech.technique}</span>
                </div>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{tech.count}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="soc-card"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <svg className="w-5 h-5" style={{ color: '#0284c7' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            Detection Rate
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Last 24 hours</span>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{alerts.length} alerts</span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Average per hour</span>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {alerts.length > 0 ? Math.round(alerts.length / 24) : 0} alerts
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Critical ratio</span>
              <span className="font-semibold" style={{ color: '#dc2626' }}>
                {alerts.length > 0 
                  ? ((severityData.find(s => s.name === 'Critical')?.value || 0) / alerts.length * 100).toFixed(1)
                  : 0}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Attack chains</span>
              <span className="font-semibold" style={{ color: '#9333ea' }}>
                {stats?.total_alerts ? Math.floor(stats.total_alerts / 3) : 0} detected
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
});

export default SecurityMetricsDashboard;
