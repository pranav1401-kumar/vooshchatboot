import React from 'react';
import { Search, Loader2, Zap } from 'lucide-react';
import './StatusIndicator.scss';

const StatusIndicator = ({ status }) => {
  if (!status) return null;

  const getIcon = () => {
    if (status.includes('cache') || status.includes('cached')) {
      return <Zap size={16} className="status-icon cached" />;
    }
    if (status.includes('search') || status.includes('Searching')) {
      return <Search size={16} className="status-icon searching" />;
    }
    return <Loader2 size={16} className="status-icon spinning" />;
  };

  const getStatusClass = () => {
    if (status.includes('cache') || status.includes('cached')) return 'cached';
    if (status.includes('search') || status.includes('Searching')) return 'searching';
    if (status.includes('Generating') || status.includes('generating')) return 'generating';
    return 'processing';
  };

  return (
    <div className={`status-indicator ${getStatusClass()}`}>
      <div className="status-content">
        {getIcon()}
        <span className="status-text">{status}</span>
      </div>
    </div>
  );
};

export default StatusIndicator;