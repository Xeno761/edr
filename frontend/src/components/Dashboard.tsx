import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import EventStream from './EventStream';
import AlertCard from './AlertCard';
import AttackMatrix from './AttackMatrix';
import KillChainTimeline from './KillChainTimeline';
import AlertDetailPanel from './AlertDetailPanel';
import AlertPriorityView from './AlertPriorityView';
import AnalystStoryView from './AnalystStoryView';
import SecurityMetricsDashboard from './SecurityMetricsDashboard';
import { apiService } from '../services/api';
import { WebSocketService } from '../services/websocket';
import { Alert, AttackChain, Statistics, Event } from '../types';
import { Sun, Moon, Activity, Zap, Shield, AlertTriangle, Server, Users, Target, Clock, FileText, BarChart3 } from 'lucide-react';

type ViewMode = 'dashboard' | 'alerts' | 'matrix' | 'timeline' | 'story' | 'priority';

const Dashboard: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [attackChains, setAttackChains] = useState<AttackChain[]>([]);
  const [stats, setStats] = useState<Statistics | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [selectedChain] = useState<AttackChain | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<string>('DISCONNECTED');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<ViewMode>('dashboard');
  
  // Theme state
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  
  // Live event panel state (Chrome devtools style - pushes content)
  const [isEventPanelOpen, setIsEventPanelOpen] = useState(false);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [tacticFilter, setTacticFilter] = useState<string>('all');
  const [resetting, setResetting] = useState(false);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Toggle theme
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Reset database
  const handleResetDatabase = async () => {
    if (!window.confirm('Are you sure you want to reset the database? All events, alerts, and attack chains will be deleted?')) {
      return;
    }
    
    try {
      setResetting(true);
      await apiService.resetDatabase();
      await loadData();
    } catch (error) {
      console.error('Error resetting database:', error);
    } finally {
      setResetting(false);
    }
  };

  // WebSocket instance
  const [wsService] = useState(() => new WebSocketService());

  // Load initial data - optimized batch fetch
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Single batch call replaces 4 sequential API calls
      const data = await apiService.fetchAllDashboardData();
      
      setAlerts(data.alerts);
      setAttackChains(data.chains);
      setStats(data.stats);
      setEvents(data.events || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Setup WebSocket and real-time updates
  useEffect(() => {
    wsService.connect();
    
    // Track last update time for adaptive polling
    let lastUpdateTime = Date.now();
    let adaptivePollInterval: NodeJS.Timeout | null = null;
    
    // Function to fetch all fresh data
    const fetchFreshData = async () => {
      try {
        lastUpdateTime = Date.now();
        
        // Fetch events
        const eventsData = await apiService.getEvents(50);
        if (eventsData.events && eventsData.events.length > 0) {
          setEvents(prev => {
            const existingIds = new Set(prev.map(e => e.id));
            const newEvents = eventsData.events.filter(e => !existingIds.has(e.id));
            if (newEvents.length > 0) {
              return [...newEvents, ...prev].slice(0, 500);
            }
            return prev;
          });
        }
        
        // Fetch alerts
        const alertsData = await apiService.getAlerts(50);
        if (alertsData.alerts && alertsData.alerts.length > 0) {
          setAlerts(prev => {
            const existingIds = new Set(prev.map(a => a.id));
            const hasNew = alertsData.alerts.some(a => !existingIds.has(a.id));
            if (hasNew) {
              return [...alertsData.alerts, ...prev].slice(0, 100);
            }
            return prev;
          });
        }
        
        // Fetch attack chains
        const chainsData = await apiService.getAttackChains(10);
        if (chainsData.chains && chainsData.chains.length > 0) {
          setAttackChains(prev => {
            const existingIds = new Set(prev.map(c => c.id));
            const hasNew = chainsData.chains.some(c => !existingIds.has(c.id));
            if (hasNew) {
              return [...chainsData.chains, ...prev].slice(0, 20);
            }
            return prev;
          });
        }
        
        // Fetch stats
        const statsData = await apiService.getStatistics();
        setStats(statsData);
      } catch (error) {
        console.error('Error fetching fresh data:', error);
      }
    };

    // Subscribe to WebSocket messages
    const unsubscribe = wsService.subscribe((message) => {
      // Immediately fetch fresh data on any detection
      if (message.type === 'new_detections') {
        fetchFreshData();
        return;
      }
      
      // Handle new events directly for speed
      if (message.type === 'new_event' && message.event) {
        setEvents(prev => {
          // Avoid duplicates
          if (prev.some(e => e.id === message.event!.id)) {
            return prev;
          }
          return [message.event!, ...prev].slice(0, 500);
        });
        lastUpdateTime = Date.now();
      }
    });

    // Connection status check
    const statusInterval = setInterval(() => {
      setConnectionStatus(wsService.getConnectionState());
    }, 1000);

    // Aggressive polling during potential activity (first 30 seconds after connection)
    const initialPollInterval = setInterval(() => {
      fetchFreshData();
    }, 3000);

    // Start adaptive polling after initial period
    setTimeout(() => {
      clearInterval(initialPollInterval);
      
      // Adaptive polling - check more frequently if recent activity
      adaptivePollInterval = setInterval(() => {
        const timeSinceUpdate = Date.now() - lastUpdateTime;
        
        // If recent activity, poll more frequently
        if (timeSinceUpdate < 30000) {
          fetchFreshData();
        }
      }, 5000);
    }, 30000);

    return () => {
      unsubscribe();
      clearInterval(statusInterval);
      clearInterval(initialPollInterval);
      if (adaptivePollInterval) clearInterval(adaptivePollInterval);
      wsService.disconnect();
    };
  }, [wsService]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      const matchesSearch = !searchQuery || 
        alert.rule_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.technique_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.tactic.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesSeverity = severityFilter === 'all' || alert.severity_label === severityFilter;
      const matchesTactic = tacticFilter === 'all' || alert.tactic === tacticFilter;
      
      return matchesSearch && matchesSeverity && matchesTactic;
    });
  }, [alerts, searchQuery, severityFilter, tacticFilter]);

  const uniqueTactics = useMemo(() => {
    return [...new Set(alerts.map(a => a.tactic))];
  }, [alerts]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: theme === 'dark' ? '#0d1117' : '#f8fafc' }}>
        <div className="text-center max-w-md">
          {/* Animated Logo */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mb-8"
          >
            <div className="relative w-32 h-32 mx-auto">
              {/* Outer ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full"
                style={{
                  border: '3px solid',
                  borderColor: theme === 'dark' ? 'rgba(6,182,212,0.3)' : 'rgba(6,182,212,0.2)',
                  borderTopColor: theme === 'dark' ? '#06b6d4' : '#0891b2',
                }}
              />
              {/* Inner ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-4 rounded-full"
                style={{
                  border: '3px solid',
                  borderColor: theme === 'dark' ? 'rgba(168,85,247,0.3)' : 'rgba(168,85,247,0.2)',
                  borderBottomColor: theme === 'dark' ? '#a855f7' : '#9333ea',
                }}
              />
              {/* Center icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <Shield className="w-12 h-12" style={{ color: theme === 'dark' ? '#06b6d4' : '#0891b2' }} />
              </div>
            </div>
          </motion.div>

          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-bold mb-2"
            style={{ color: theme === 'dark' ? '#e6edf3' : '#1e293b' }}
          >
            <span style={{ color: theme === 'dark' ? '#06b6d4' : '#0891b2' }}>APEX</span>
            <span style={{ color: theme === 'dark' ? '#6b7280' : '#94a3b8' }}>-EDR</span>
          </motion.h1>

          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-lg mb-8"
            style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}
          >
            SOC Analyst Dashboard
          </motion.p>

          {/* Loading steps */}
          <div className="space-y-3">
            {[
              { icon: Zap, text: 'Initializing detection engine...', delay: 0.4 },
              { icon: Server, text: 'Loading system events...', delay: 0.5 },
              { icon: Target, text: 'Processing security alerts...', delay: 0.6 },
              { icon: BarChart3, text: 'Building threat matrix...', delay: 0.7 },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: item.delay }}
                className="flex items-center gap-3"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity, delay: item.delay }}
                >
                  <item.icon className="w-5 h-5" style={{ color: theme === 'dark' ? '#06b6d4' : '#0891b2' }} />
                </motion.div>
                <span style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>{item.text}</span>
              </motion.div>
            ))}
          </div>

          {/* Progress bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 2, ease: 'easeInOut' }}
            className="mt-8 h-1 rounded-full overflow-hidden"
            style={{ background: theme === 'dark' ? '#21262d' : '#e2e8f0' }}
          >
            <motion.div
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full w-1/2 rounded-full"
              style={{ 
                background: `linear-gradient(90deg, ${theme === 'dark' ? '#06b6d4' : '#0891b2'}, ${theme === 'dark' ? '#a855f7' : '#9333ea'})` 
              }}
            />
          </motion.div>
        </div>
      </div>
    );
  }

  const viewTabs: Array<{id: ViewMode; label: string; icon: typeof BarChart3; count?: number}> = [
    { id: 'dashboard', label: 'Overview', icon: BarChart3 },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle, count: alerts.length },
    { id: 'priority', label: 'Priority', icon: Target },
    { id: 'matrix', label: 'MITRE ATT&CK', icon: Users },
    { id: 'timeline', label: 'Kill Chain', icon: Clock },
    { id: 'story', label: 'Analysis', icon: FileText },
  ];

  return (
    <div className="min-h-screen transition-all duration-300" style={{ 
      background: theme === 'dark' ? '#0d1117' : '#f8fafc',
      marginRight: isEventPanelOpen ? '420px' : '0'
    }}>
      {/* Header */}
      <header 
        className="sticky top-0 z-50 border-b transition-all duration-300"
        style={{ 
          background: theme === 'dark' ? '#161b22' : '#ffffff',
          borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
        }}
      >
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-12 h-12 rounded-xl flex items-center justify-center border"
              style={{ 
                background: theme === 'dark' ? 'rgba(6,182,212,0.1)' : 'rgba(6,182,212,0.1)',
                borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
              }}
            >
              <Shield className="w-6 h-6" style={{ color: '#06b6d4' }} />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-3" style={{ color: theme === 'dark' ? '#e6edf3' : '#1e293b' }}>
                <span style={{ color: '#06b6d4' }}>APEX</span>
                <span style={{ color: theme === 'dark' ? '#6b7280' : '#94a3b8' }}>-EDR</span>
              </h1>
              <p className="text-sm" style={{ color: theme === 'dark' ? '#6b7280' : '#94a3b8' }}>SOC Analyst Dashboard</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {stats && (
              <div className="hidden lg:flex items-center gap-3">
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg border"
                  style={{ 
                    background: theme === 'dark' ? '#0a0c10' : '#f1f5f9',
                    borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
                  <div className="text-right">
                    <div className="text-sm" style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>Active Threats</div>
                    <div className="text-base font-semibold" style={{ color: theme === 'dark' ? '#e6edf3' : '#1e293b' }}>{stats.total_alerts}</div>
                  </div>
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg border"
                  style={{ 
                    background: theme === 'dark' ? '#0a0c10' : '#f1f5f9',
                    borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></div>
                  <div className="text-right">
                    <div className="text-sm" style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>Critical</div>
                    <div className="text-base font-semibold text-red-400">{stats.critical_alerts}</div>
                  </div>
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg border"
                  style={{ 
                    background: theme === 'dark' ? '#0a0c10' : '#f1f5f9',
                    borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-orange-400 animate-pulse"></div>
                  <div className="text-right">
                    <div className="text-sm" style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>High</div>
                    <div className="text-base font-semibold text-orange-400">{stats.high_alerts}</div>
                  </div>
                </motion.div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2"
              >
                <div className={`w-2 h-2 rounded-full ${connectionStatus === 'CONNECTED' ? 'bg-green-400' : 'bg-gray-400'} animate-pulse`}></div>
                <span className="text-base font-medium" style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>
                  {connectionStatus === 'CONNECTED' ? 'LIVE' : 'OFFLINE'}
                </span>
              </motion.div>

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleTheme}
                className="p-2.5 rounded-lg border transition-colors"
                style={{ 
                  background: theme === 'dark' ? '#0a0c10' : '#f1f5f9',
                  borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0',
                  color: theme === 'dark' ? '#8b949e' : '#64748b'
                }}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </motion.button>

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleResetDatabase}
                disabled={resetting}
                className="px-4 py-2 rounded-lg text-base font-medium transition-all"
                style={{ 
                  background: resetting ? '#374151' : 'rgba(239,68,68,0.1)',
                  color: resetting ? '#9ca3af' : '#ef4444',
                  border: `1px solid ${resetting ? 'transparent' : 'rgba(239,68,68,0.2)'}`
                }}
              >
                {resetting ? 'Resetting...' : 'Reset DB'}
              </motion.button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <div 
        className="border-b sticky top-[72px] z-40 backdrop-blur-sm"
        style={{ 
          background: theme === 'dark' ? 'rgba(13,17,23,0.8)' : 'rgba(248,250,252,0.8)',
          borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
        }}
      >
        <div className="container mx-auto px-6 py-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {viewTabs.map((tab) => {
              const Icon = tab.icon || BarChart3;
              return (
                <motion.button
                  key={tab.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setActiveView(tab.id as ViewMode)}
                  className={`tab-soc flex items-center gap-2 whitespace-nowrap text-base ${
                    activeView === tab.id ? 'tab-soc-active' : ''
                  }`}
                  style={{ 
                    color: activeView === tab.id ? '#06b6d4' : (theme === 'dark' ? '#8b949e' : '#64748b')
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label || tab.id}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="ml-1 px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-sm">
                      {tab.count}
                    </span>
                  )}
                </motion.button>
              );
            })}
          
            {/* Live Events Toggle Button - Fixed at end */}
            <div className="flex-1" />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsEventPanelOpen(!isEventPanelOpen)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                isEventPanelOpen ? 'text-cyan-400' : ''
              }`}
              style={{ 
                background: isEventPanelOpen ? 'rgba(6,182,212,0.1)' : 'transparent',
                borderColor: isEventPanelOpen ? 'rgba(6,182,212,0.3)' : (theme === 'dark' ? '#30363d' : '#e2e8f0'),
                color: isEventPanelOpen ? '#06b6d4' : (theme === 'dark' ? '#8b949e' : '#64748b')
              }}
            >
              <Activity className="w-5 h-5" />
              <span className="text-base font-medium">Live Events</span>
              <div className={`w-2 h-2 rounded-full ${!isEventPanelOpen ? 'bg-green-400 animate-pulse' : ''}`}></div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-6 transition-all duration-300">
        <AnimatePresence mode="wait">
          {activeView === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <SecurityMetricsDashboard alerts={alerts} stats={stats} />

              <div className="soc-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold" style={{ color: theme === 'dark' ? '#e6edf3' : '#1e293b' }}>Recent Alerts</h3>
                  <button 
                    onClick={() => setActiveView('alerts')}
                    className="text-sm text-cyan-400 hover:text-cyan-300"
                  >
                    View All →
                  </button>
                </div>
                <div className="space-y-3">
                  {filteredAlerts.slice(0, 5).map((alert, index) => (
                    <motion.div
                      key={alert.id || index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <AlertCard 
                        alert={alert} 
                        onClick={() => setSelectedAlert(alert)}
                        compact
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeView === 'alerts' && (
            <motion.div
              key="alerts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="soc-card">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <input
                      type="text"
                      placeholder="Search alerts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-soc"
                    />
                  </div>
                  <select
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    className="select-soc w-40"
                  >
                    <option value="all">All Severity</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                    <option value="INFO">Info</option>
                  </select>
                  <select
                    value={tacticFilter}
                    onChange={(e) => setTacticFilter(e.target.value)}
                    className="select-soc w-48"
                  >
                    <option value="all">All Tactics</option>
                    {uniqueTactics.map((tactic) => (
                      <option key={tactic} value={tactic}>{tactic}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {filteredAlerts.map((alert, index) => (
                  <motion.div
                    key={alert.id || `${alert.rule_id}-${alert.timestamp}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <AlertCard 
                      alert={alert} 
                      onClick={() => setSelectedAlert(alert)}
                    />
                  </motion.div>
                ))}
                
                {filteredAlerts.length === 0 && (
                  <div className="soc-card text-center py-12">
                    <p style={{ color: theme === 'dark' ? '#8b949e' : '#64748b' }}>No alerts match your filters</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeView === 'priority' && (
            <motion.div
              key="priority"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AlertPriorityView 
                alerts={filteredAlerts}
                selectedAlert={selectedAlert}
                onAlertClick={setSelectedAlert}
              />
            </motion.div>
          )}

          {activeView === 'matrix' && (
            <motion.div
              key="matrix"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AttackMatrix fullScreen />
            </motion.div>
          )}

          {activeView === 'timeline' && (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <KillChainTimeline attackChains={attackChains} />
            </motion.div>
          )}

          {activeView === 'story' && (
            <motion.div
              key="story"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AnalystStoryView 
                alerts={filteredAlerts}
                attackChains={attackChains}
                selectedChain={selectedChain}
                onAlertClick={setSelectedAlert}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <AlertDetailPanel
          alert={selectedAlert}
          onClose={() => setSelectedAlert(null)}
        />
      )}

      {/* Slide-out Live Events Panel - Pushes content style */}
      <AnimatePresence>
        {isEventPanelOpen && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-[420px] z-50 flex flex-col shadow-2xl"
            style={{ 
              background: theme === 'dark' ? '#161b22' : '#ffffff',
              borderLeft: `1px solid ${theme === 'dark' ? '#30363d' : '#e2e8f0'}`
            }}
          >
            {/* Panel Header */}
            <div 
              className="flex items-center justify-between p-4 border-b"
              style={{ 
                background: theme === 'dark' ? '#0d1117' : '#f8fafc',
                borderColor: theme === 'dark' ? '#30363d' : '#e2e8f0'
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(6,182,212,0.1)' }}
                >
                  <Activity className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold" style={{ color: theme === 'dark' ? '#e6edf3' : '#1e293b' }}>Live Event Stream</h3>
                  <p className="text-xs" style={{ color: theme === 'dark' ? '#6b7280' : '#94a3b8' }}>
                    {events.length} events • Real-time
                  </p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsEventPanelOpen(false)}
                className="p-2 rounded-lg transition-colors"
                style={{ 
                  background: theme === 'dark' ? '#0a0c10' : '#f1f5f9',
                  color: theme === 'dark' ? '#8b949e' : '#64748b'
                }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </motion.button>
            </div>
            
            {/* Event Stream Content */}
            <div className="flex-1 overflow-hidden">
              <EventStream maxHeight="100%" liveEvents={events} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
