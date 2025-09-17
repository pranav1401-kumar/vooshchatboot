import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, AlertCircle } from 'lucide-react';
import { useChat } from '../contexts/ChatContext';
import { useSocket } from '../contexts/SocketContext';
import MessageList from './MessageList';
import StatusIndicator from './StatusIndicator';
import WelcomeScreen from './WelcomeScreen';
import './ChatInterface.scss';

const ChatInterface = ({ sessionId }) => {
  const [input, setInput] = useState('');
  const [inputHeight, setInputHeight] = useState('auto');
  const textareaRef = useRef(null);
  const { 
    messages, 
    sendMessage, 
    setTyping, 
    isBotTyping, 
    loading, 
    streamingMessage,
    status,
    error 
  } = useChat();
  const { isConnected } = useSocket();

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const maxHeight = 120; // Max 5 lines approximately
      textareaRef.current.style.height = Math.min(scrollHeight, maxHeight) + 'px';
    }
  }, [input]);

  // Handle input change
  const handleInputChange = (e) => {
    const value = e.target.value;
    setInput(value);
    
    // Send typing indicator
    if (value.trim() && !loading) {
      setTyping(true);
    } else {
      setTyping(false);
    }
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!input.trim() || loading || !isConnected) {
      return;
    }

    const message = input.trim();
    setInput('');
    setTyping(false);
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    sendMessage(message);
  };

  // Handle key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Stop typing when input loses focus
  const handleBlur = () => {
    setTyping(false);
  };

  const hasMessages = messages.length > 0 || streamingMessage;

  return (
    <div className="chat-interface">
      {error && (
        <div className="error-banner">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="chat-content">
        {!hasMessages ? (
          <WelcomeScreen onSampleClick={setInput} />
        ) : (
          <MessageList 
            messages={messages}
            streamingMessage={streamingMessage}
            isBotTyping={isBotTyping}
          />
        )}
      </div>

      {status && <StatusIndicator status={status} />}

      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="chat-form">
          <div className="input-wrapper">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              onBlur={handleBlur}
              placeholder={
                !isConnected 
                  ? "Connecting to chat server..." 
                  : loading 
                    ? "Processing your message..."
                    : "Ask me about the latest news..."
              }
              disabled={loading || !isConnected}
              className="chat-input"
              rows={1}
              maxLength={process.env.REACT_APP_MAX_MESSAGE_LENGTH || 1000}
            />
            
            <button
              type="submit"
              disabled={!input.trim() || loading || !isConnected}
              className="send-button"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 size={20} className="spinning" />
              ) : (
                <Send size={20} />
              )}
            </button>
          </div>
          
          <div className="input-footer">
            <div className="character-count">
              {input.length}/{process.env.REACT_APP_MAX_MESSAGE_LENGTH || 1000}
            </div>
            
            {!isConnected && (
              <div className="connection-status">
                <div className="status-dot offline"></div>
                Disconnected
              </div>
            )}
            
            {isConnected && (
              <div className="connection-status">
                <div className="status-dot online"></div>
                Connected
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;