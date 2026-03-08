import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Eye, 
  EyeOff, 
  Shield, 
  Activity,
  Clock,
  TrendingUp,
  AlertTriangle,
  FileText,
  Copy,
  CheckCircle
} from 'lucide-react';

interface InvestigationData {
  alert: any;
  relatedEvents: any[];
  attackChain: any[];
  timeline: any[];
  indicators: string[];
  recommendations: string[];
}

interface InvestigationPanelProps {
  data: InvestigationData;
  isOpen: boolean;
  onClose: () => void;
}

export const InvestigationPanel: React.FC<InvestigationPanelProps> = ({
  data,
  isOpen,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'indicators' | 'recommendations'>('overview');
  const [copied, setCopied] = useState(false);

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const getSeverityColor = (severity: string) => {
    const upperSeverity = severity.toUpperCase();
    if (upperSeverity.includes('CRIT')) return 'bg-red-500/10 text-red-400 border-red-500/30';
    if (upperSeverity.includes('HIGH')) return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
    if (upperSeverity.includes('MED')) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
    if (upperSeverity.includes('LOW')) return 'bg-green-500/10 text-green-400 border-green-500/30';
    return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Eye },
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'indicators', label: 'Indicators', icon: TrendingUp },
    { id: 'recommendations', label: 'Actions', icon: Shield },
  ];

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="soc-card w-full max-w-6xl max-h-[80vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-soc-border">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border ${getSeverityColor(data.alert.severity_label)}`}>
              <AlertTriangle className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{data.alert.rule_name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-1 rounded text-xs font-medium border ${getSeverityColor(data.alert.severity_label)}`}>
                  {data.alert.severity_label}
                </span>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-gray-400">{data.alert.tactic}</span>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-cyan-400 font-mono">{data.alert.technique_id}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => copyToClipboard(JSON.stringify(data, null, 2))}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-soc-border text-gray-400 hover:text-white hover:border-cyan-500/50 transition-all"
            >
              {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              <span className="text-xs">{copied ? 'Copied!' : 'Copy Report'}</span>
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-soc-border text-gray-400 hover:text-white hover:border-red-500/50 transition-all"
            >
              <EyeOff className="w-4 h-4" />
              <span className="text-xs">Close</span>
            </motion.button>
          </div>
        </div>

        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 border-r border-soc-border bg-soc-darker/50">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Investigation</h3>
              <div className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <motion.button
                      key={tab.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === tab.id
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                          : 'text-gray-400 hover:text-white hover:bg-soc-darker'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto">
            <div className="p-6">
              <AnimatePresence mode="wait">
                {activeTab === 'overview' && (
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    {/* Alert Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="soc-card">
                        <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Alert Information
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Rule ID:</span>
                            <span className="text-white font-mono">{data.alert.rule_id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Timestamp:</span>
                            <span className="text-white">{formatTime(data.alert.timestamp)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Computer:</span>
                            <span className="text-white">{data.alert.raw_event.computer}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Process:</span>
                            <span className="text-white font-mono">{data.alert.raw_event.process_name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">User:</span>
                            <span className="text-white">{data.alert.raw_event.user}</span>
                          </div>
                        </div>
                      </div>

                      <div className="soc-card">
                        <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" />
                          Threat Intelligence
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Technique:</span>
                            <span className="text-cyan-400 font-mono">{data.alert.technique_id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Tactic:</span>
                            <span className="text-white">{data.alert.tactic}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Confidence:</span>
                            <span className="text-white">{data.alert.confidence}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Score:</span>
                            <span className="text-white">{data.alert.severity * 20}/100</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="soc-card">
                      <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Alert Description
                      </h4>
                      <p className="text-gray-300 leading-relaxed">{data.alert.explanation.what}</p>
                    </div>

                    {/* Related Events */}
                    <div className="soc-card">
                      <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                        <Activity className="w-4 h-4" />
                        Related Events ({data.relatedEvents.length})
                      </h4>
                      <div className="space-y-2">
                        {data.relatedEvents.slice(0, 5).map((event, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-soc-darker rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full bg-cyan-400"></div>
                              <div>
                                <span className="text-white text-sm font-mono">{event.event_type}</span>
                                <div className="text-xs text-gray-400">{formatTime(event.timestamp)}</div>
                              </div>
                            </div>
                            <span className="text-xs text-gray-400 font-mono">{event.process_name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'timeline' && (
                  <motion.div
                    key="timeline"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-4"
                  >
                    {data.timeline.map((event, index) => (
                      <div key={index} className="flex items-center gap-4 p-4 border border-soc-border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full bg-cyan-400"></div>
                          <span className="text-xs text-gray-400 font-mono">{formatTime(event.timestamp)}</span>
                        </div>
                        <div className="flex-1">
                          <h5 className="text-white font-medium">{event.description}</h5>
                          <p className="text-gray-400 text-sm">{event.details}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-cyan-400 font-mono">{event.technique}</span>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}

                {activeTab === 'indicators' && (
                  <motion.div
                    key="indicators"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-4"
                  >
                    <div className="soc-card">
                      <h4 className="text-sm font-semibold text-white mb-3">IOC Indicators</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {data.indicators.map((indicator, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-soc-darker rounded-lg">
                            <span className="text-white font-mono text-sm">{indicator}</span>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => copyToClipboard(indicator)}
                              className="text-xs text-gray-400 hover:text-white"
                            >
                              Copy
                            </motion.button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'recommendations' && (
                  <motion.div
                    key="recommendations"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-4"
                  >
                    <div className="soc-card">
                      <h4 className="text-sm font-semibold text-white mb-3">Immediate Actions</h4>
                      <div className="space-y-3">
                        {data.recommendations.map((action, index) => (
                          <div key={index} className="flex items-start gap-3 p-3 bg-soc-darker rounded-lg">
                            <div className="w-2 h-2 rounded-full bg-red-400 mt-2"></div>
                            <span className="text-white text-sm">{action}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default InvestigationPanel;