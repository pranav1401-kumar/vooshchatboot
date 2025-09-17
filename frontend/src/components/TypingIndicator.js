import React from 'react';
import { Bot } from 'lucide-react';
import './TypingIndicator.scss';

const TypingIndicator = () => {
  return (
    <div className="message bot typing-indicator">
      <div className="message-wrapper">
        <div className="message-avatar">
          <Bot size={16} />
        </div>
        
        <div className="message-content">
          <div className="message-header">
            <span className="message-sender">AI Assistant</span>
          </div>
          
          <div className="message-body">
            <div className="typing-animation">
              <div className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span className="typing-text">is thinking...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;