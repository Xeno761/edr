import React, { useCallback, useEffect, useState, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  BackgroundVariant,
  NodeTypes,
} from 'reactflow';
import { motion } from 'framer-motion';
import { Alert, AttackChain } from '../types';

interface AttackGraphProps {
  alerts: Alert[];
  attackChains: AttackChain[];
  selectedAlert?: Alert | null;
  onNodeClick?: (alert: Alert) => void;
}

// Custom node component for attack stages
const AttackNode: React.FC<{ data: { alert: Alert; isActive: boolean; index: number } }> = ({ data }) => {
  const { alert, isActive, index } = data;
  
  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      CRITICAL: '#ff2d55',
      HIGH: '#ff9500',
      MEDIUM: '#ffcc00',
      LOW: '#30d158',
      INFO: '#64d2ff',
    };
    return colors[severity] || '#64d2ff';
  };

  const severityColor = getSeverityColor(alert.severity_label);

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 200 }}
      className="relative"
    >
      <div
        className={`px-4 py-3 rounded-xl border-2 min-w-[200px] cursor-pointer transition-all duration-300 ${
          isActive 
            ? 'shadow-lg shadow-opacity-50' 
            : ''
        }`}
        style={{
          background: 'rgba(26, 35, 50, 0.9)',
          borderColor: severityColor,
          boxShadow: isActive ? `0 0 20px ${severityColor}66` : 'none',
        }}
      >
        {/* Glow effect for active node */}
        {isActive && (
          <div 
            className="absolute inset-0 rounded-xl animate-pulse"
            style={{
              background: `radial-gradient(circle at center, ${severityColor}22 0%, transparent 70%)`,
            }}
          />
        )}
        
        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center gap-2 mb-2">
            <div 
              className="w-2 h-2 rounded-full"
              style={{ background: severityColor }}
            />
            <span 
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: severityColor }}
            >
              {alert.severity_label}
            </span>
          </div>
          
          {/* Technique ID */}
          <div className="font-mono text-xs text-gray-400 mb-1">
            {alert.technique_id}
          </div>
          
          {/* Rule Name */}
          <div className="font-semibold text-white text-sm mb-2 line-clamp-2">
            {alert.rule_name}
          </div>
          
          {/* Tactic */}
          <div 
            className="inline-block px-2 py-1 rounded-md text-xs font-medium"
            style={{ 
              background: `${severityColor}22`, 
              color: severityColor 
            }}
          >
            {alert.tactic}
          </div>
        </div>

        {/* Index indicator */}
        <div 
          className="absolute -top-3 -right-3 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
          style={{ background: severityColor }}
        >
          {index + 1}
        </div>
      </div>
    </motion.div>
  );
};

const AttackGraph: React.FC<AttackGraphProps> = ({
  alerts,
  attackChains,
  selectedAlert,
  onNodeClick,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Convert alerts to graph nodes
  const graphData = useMemo(() => {
    const newNodes: Node[] = [];
    const newEdges: Edge[] = [];

    if (attackChains.length > 0) {
      // Use attack chains for the graph
      attackChains.forEach((chain, chainIndex) => {
        const chainAlerts = alerts.filter(a => 
          chain.alert_ids.includes(a.id || 0) || 
          chain.techniques.includes(a.technique_id)
        );

        chainAlerts.forEach((alert, index) => {
          const nodeId = `chain-${chainIndex}-node-${index}`;
          
          newNodes.push({
            id: nodeId,
            type: 'custom',
            position: { 
              x: 250 + (index * 280), 
              y: chainIndex * 200 
            },
            data: { 
              alert,
              isActive: selectedAlert?.id === alert.id,
              index 
            },
          });

          // Create edges between sequential nodes
          if (index > 0) {
            const prevNodeId = `chain-${chainIndex}-node-${index - 1}`;
            newEdges.push({
              id: `edge-${prevNodeId}-${nodeId}`,
              source: prevNodeId,
              target: nodeId,
              type: 'smoothstep',
              animated: index === chainAlerts.length - 1,
              style: { 
                stroke: '#06b6d4',
                strokeWidth: 2,
              },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: '#06b6d4',
              },
            });
          }
        });
      });
    } else if (alerts.length > 0) {
      // Fall back to individual alerts
      const sortedAlerts = [...alerts]
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .slice(0, 10);

      sortedAlerts.forEach((alert, index) => {
        const nodeId = `alert-${alert.id || index}`;
        
        newNodes.push({
          id: nodeId,
          type: 'custom',
          position: { 
            x: 250 + (index * 280) % 840,
            y: Math.floor(index / 4) * 200 + 50
          },
          data: { 
            alert,
            isActive: selectedAlert?.id === alert.id,
            index 
          },
        });

        if (index > 0) {
          const prevNodeId = `alert-${sortedAlerts[index - 1].id || index - 1}`;
          newEdges.push({
            id: `edge-${prevNodeId}-${nodeId}`,
            source: prevNodeId,
            target: nodeId,
            type: 'smoothstep',
            animated: index === sortedAlerts.length - 1,
            style: { 
              stroke: '#06b6d4',
              strokeWidth: 2,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#06b6d4',
            },
          });
        }
      });
    }

    return { nodes: newNodes, edges: newEdges };
  }, [alerts, attackChains, selectedAlert]);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setNodes(graphData.nodes);
      setEdges(graphData.edges);
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [graphData, setNodes, setEdges]);

  const nodeTypes: NodeTypes = useMemo(() => ({
    custom: AttackNode as any,
  }), []);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (onNodeClick && node.data?.alert) {
        onNodeClick(node.data.alert);
      }
    },
    [onNodeClick]
  );

  if (isLoading) {
    return (
      <div className="soc-card h-[500px] flex items-center justify-center">
        <div className="text-center">
          <div className="spinner-soc mx-auto mb-4"></div>
          <p className="text-gray-400">Building attack graph...</p>
        </div>
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="soc-card h-[500px] flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔗</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Attack Data</h3>
          <p className="text-gray-400 text-sm max-w-md">
            Attack graph will visualize detected threats and their relationships once alerts are generated.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="soc-card p-0 overflow-hidden" style={{ height: '500px' }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-soc-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Attack Graph</h3>
            <p className="text-xs text-gray-400">Live threat visualization</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
            <span className="text-xs text-gray-400">Live</span>
          </div>
          <div className="text-sm text-gray-400">
            {nodes.length} nodes
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="h-[calc(100%-70px)]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          attributionPosition="bottom-left"
          proOptions={{ hideAttribution: true }}
        >
          <Background 
            variant={BackgroundVariant.Dots} 
            gap={30} 
            size={1}
            color="rgba(45, 55, 72, 0.5)"
          />
          <Controls 
            showInteractive={false}
            style={{ 
              background: '#1a2332', 
              borderRadius: '10px',
              border: '1px solid #2d3748'
            }}
          />
        </ReactFlow>
      </div>
    </div>
  );
};

export default AttackGraph;
