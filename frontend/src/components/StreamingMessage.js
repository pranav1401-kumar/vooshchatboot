import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, Clock } from 'lucide-react';
import './Message.scss';

const StreamingMessage = ({ message, timestamp }) => {
  const formatTimestamp = (timestamp) => {
    if (timestamp === 'now') return 'now';
    
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    } catch {
      return 'now';
    }
  };

  return (
    <div className="message bot streaming">
      <div className="message-wrapper">
        <div className="message-avatar">
          <Bot size={16} />
        </div>
        
        <div className="message-content">
          <div className="message-header">
            <span className="message-sender">AI Assistant</span>
            <span className="streaming-indicator">
              <span className="streaming-dots">
                <span></span>
                <span></span>
                <span></span>
              </span>
              Typing...
            </span>
          </div>
          
          <div className="message-body">
            <div className="bot-message streaming-content">
              <ReactMarkdown>
                {message.content}
              </ReactMarkdown>
              <span className="cursor">|</span>
            </div>
          </div>

          <div className="message-footer">
            <div className="message-timestamp">
              <Clock size={12} />
              {formatTimestamp(timestamp)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreamingMessage;