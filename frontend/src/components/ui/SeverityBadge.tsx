import React from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';

interface SeverityBadgeProps {
  severity: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  showLabel?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  size = 'md',
  showIcon = true,
  showLabel = true
}) => {
  const getSeverityConfig = (severity: string) => {
    const upperSeverity = severity.toUpperCase();
    
    if (upperSeverity.includes('CRIT')) {
      return {
        bg: 'bg-red-500/15',
        text: 'text-red-400',
        border: 'border-red-500/30',
        icon: AlertTriangle,
        pulse: 'animate-pulse'
      };
    } else if (upperSeverity.includes('HIGH')) {
      return {
        bg: 'bg-orange-500/15',
        text: 'text-orange-400',
        border: 'border-orange-500/30',
        icon: AlertTriangle,
        pulse: ''
      };
    } else if (upperSeverity.includes('MED')) {
      return {
        bg: 'bg-yellow-500/15',
        text: 'text-yellow-400',
        border: 'border-yellow-500/30',
        icon: AlertCircle,
        pulse: ''
      };
    } else if (upperSeverity.includes('LOW')) {
      return {
        bg: 'bg-green-500/15',
        text: 'text-green-400',
        border: 'border-green-500/30',
        icon: CheckCircle,
        pulse: ''
      };
    } else {
      return {
        bg: 'bg-blue-500/15',
        text: 'text-blue-400',
        border: 'border-blue-500/30',
        icon: Shield,
        pulse: ''
      };
    }
  };

  const config = getSeverityConfig(severity);
  const IconComponent = config.icon;

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.05 }}
      className={`inline-flex items-center gap-2 rounded-lg border ${config.bg} ${config.border} ${config.text} ${sizeClasses[size]} font-medium transition-all shadow-sm ${config.pulse}`}
    >
      {showIcon && <IconComponent className="w-4 h-4" />}
      {showLabel && (
        <span className="capitalize font-semibold">
          {severity}
        </span>
      )}
    </motion.div>
  );
};

export default SeverityBadge;