import React from 'react';
import { motion } from 'framer-motion';

interface SkeletonLoaderProps {
  type?: 'card' | 'table' | 'chart' | 'list' | 'dashboard';
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'card',
  count = 1,
  className = ''
}) => {
  const baseClasses = 'bg-soc-border rounded animate-pulse';
  
  const renderSkeleton = (index: number) => {
    switch (type) {
      case 'card':
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`soc-card p-6 ${className}`}
          >
            <div className={`${baseClasses} h-4 w-3/4 mb-4`}></div>
            <div className={`${baseClasses} h-3 w-1/2 mb-2`}></div>
            <div className={`${baseClasses} h-3 w-5/6 mb-2`}></div>
            <div className={`${baseClasses} h-3 w-2/3`}></div>
          </motion.div>
        );
      
      case 'table':
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`soc-card overflow-hidden ${className}`}
          >
            <div className={`${baseClasses} h-12 w-full mb-4`}></div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 border-b border-soc-border">
                <div className={`${baseClasses} h-4 w-16`}></div>
                <div className={`${baseClasses} h-4 w-24`}></div>
                <div className={`${baseClasses} h-4 w-32`}></div>
                <div className={`${baseClasses} h-4 w-20`}></div>
                <div className={`${baseClasses} h-4 w-16`}></div>
              </div>
            ))}
          </motion.div>
        );
      
      case 'chart':
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`soc-card p-6 ${className}`}
          >
            <div className={`${baseClasses} h-6 w-1/3 mb-6`}></div>
            <div className={`${baseClasses} h-64 w-full`}></div>
          </motion.div>
        );
      
      case 'list':
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`soc-card ${className}`}
          >
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-4 border-b border-soc-border">
                <div className="flex items-center gap-3">
                  <div className={`${baseClasses} h-8 w-8 rounded-full`}></div>
                  <div>
                    <div className={`${baseClasses} h-4 w-32 mb-1`}></div>
                    <div className={`${baseClasses} h-3 w-24`}></div>
                  </div>
                </div>
                <div className={`${baseClasses} h-6 w-16`}></div>
              </div>
            ))}
          </motion.div>
        );
      
      case 'dashboard':
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}
          >
            {[...Array(4)].map((_, i) => (
              <div key={i} className="soc-card p-6">
                <div className={`${baseClasses} h-4 w-1/2 mb-4`}></div>
                <div className={`${baseClasses} h-8 w-3/4 mb-2`}></div>
                <div className={`${baseClasses} h-3 w-1/2`}></div>
              </div>
            ))}
          </motion.div>
        );
      
      default:
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={`${baseClasses} ${className}`}
          ></motion.div>
        );
    }
  };

  return (
    <div className={type === 'dashboard' ? '' : 'space-y-4'}>
      {[...Array(count)].map((_, index) => renderSkeleton(index))}
    </div>
  );
};

export default SkeletonLoader;