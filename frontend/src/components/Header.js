import React from 'react';
import { Menu, Sun, Moon, Plus, Trash2, Newspaper } from 'lucide-react';
import { useChat } from '../contexts/ChatContext';
import { useSocket } from '../contexts/SocketContext';
import './Header.scss';

const Header = ({ onToggleSidebar, onToggleTheme, isDarkMode, onNewSession }) => {
  const { clearHistory, messages } = useChat();
  const { isConnected } = useSocket();

  const handleClearHistory = () => {
    if (messages.length === 0) return;
    
    if (window.confirm('Are you sure you want to clear the chat history? This action cannot be undone.')) {
      clearHistory();
    }
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <button 
          className="header-button menu-button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>
        
        <div className="app-title">
          <Newspaper size={24} className="app-icon" />
          <span className="title-text">RAG News Chatbot</span>
        </div>
      </div>

      <div className="header-center">
        <div className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
          <div className="status-dot"></div>
          <span className="status-text">
            {isConnected ? 'Connected' : 'Connecting...'}
          </span>
        </div>
      </div>

      <div className="header-right">
        <button
          className="header-button"
          onClick={onNewSession}
          aria-label="Start new chat"
          title="Start new chat session"
        >
          <Plus size={18} />
        </button>

        <button
          className="header-button"
          onClick={handleClearHistory}
          disabled={messages.length === 0}
          aria-label="Clear chat history"
          title="Clear chat history"
        >
          <Trash2 size={18} />
        </button>

        <button
          className="header-button theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
          title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
        >
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
};

export default Header;