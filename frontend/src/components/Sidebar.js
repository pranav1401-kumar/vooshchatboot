import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Clock, BarChart3, Settings, Info } from 'lucide-react';
import { useChat } from '../contexts/ChatContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import './Sidebar.scss';

const Sidebar = ({ isOpen, onClose, sessionId }) => {
  const [activeTab, setActiveTab] = useState('chat');
  const [stats, setStats] = useState(null);
  const [newsStats, setNewsStats] = useState(null);
  const { messages } = useChat();
  const { isConnected } = useSocket();

  useEffect(() => {
    if (isOpen && activeTab === 'stats') {
      fetchStats();
    }
  }, [isOpen, activeTab, sessionId]);

  const fetchStats = async () => {
    try {
      const [sessionResponse, newsResponse] = await Promise.all([
        axios.get(`/api/session/${sessionId}/stats`),
        axios.get('/api/news/stats')
      ]);
      
      setStats(sessionResponse.data.stats);
      setNewsStats(newsResponse.data.collection);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const formatDuration = (ms) => {
    if (!ms) return '0 minutes';
    
    const minutes = Math.floor(ms / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      const remainingMinutes = minutes % 60;
      return `${hours}h ${remainingMinutes}m`;
    }
    
    return `${minutes} minutes`;
  };

  const tabs = [
    { id: 'chat', label: 'Chat History', icon: MessageSquare },
    { id: 'stats', label: 'Statistics', icon: BarChart3 },
    { id: 'about', label: 'About', icon: Info }
  ];

  if (!isOpen) return null;

  return (
    <>
      <div className="sidebar-overlay" onClick={onClose} />
      <div className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Chat Panel</h2>
          <button 
            className="close-button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="sidebar-content">
          {activeTab === 'chat' && (
            <div className="chat-history-tab">
              <div className="section">
                <h3 className="section-title">Current Session</h3>
                <div className="session-info">
                  <div className="info-item">
                    <span className="info-label">Session ID:</span>
                    <span className="info-value">{sessionId.slice(0, 8)}...</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Messages:</span>
                    <span className="info-value">{messages.length}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Status:</span>
                    <span className={`status ${isConnected ? 'connected' : 'disconnected'}`}>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="section">
                <h3 className="section-title">Recent Messages</h3>
                <div className="recent-messages">
                  {messages.slice(0, 5).map((message, index) => (
                    <div key={message.id || index} className="message-preview">
                      <div className="message-sender">
                        {message.type === 'user' ? 'You' : 'AI'}
                      </div>
                      <div className="message-content">
                        {message.content.length > 80 
                          ? message.content.substring(0, 80) + '...'
                          : message.content}
                      </div>
                      <div className="message-time">
                        <Clock size={12} />
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
                  {messages.length === 0 && (
                    <div className="empty-state">
                      <MessageSquare size={32} />
                      <p>No messages yet</p>
                      <p>Start a conversation to see your chat history here</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="stats-tab">
              <div className="section">
                <h3 className="section-title">Session Statistics</h3>
                {stats ? (
                  <div className="stats-grid">
                    <div className="stat-item">
                      <div className="stat-value">{stats.totalMessages}</div>
                      <div className="stat-label">Total Messages</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{stats.userMessages}</div>
                      <div className="stat-label">Your Messages</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{stats.botMessages}</div>
                      <div className="stat-label">AI Responses</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{formatDuration(stats.sessionDuration)}</div>
                      <div className="stat-label">Session Duration</div>
                    </div>
                  </div>
                ) : (
                  <div className="loading-stats">Loading statistics...</div>
                )}
              </div>

              <div className="section">
                <h3 className="section-title">News Database</h3>
                {newsStats ? (
                  <div className="stats-grid">
                    <div className="stat-item">
                      <div className="stat-value">{newsStats.pointsCount || 0}</div>
                      <div className="stat-label">Articles Indexed</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{newsStats.vectorsCount || 0}</div>
                      <div className="stat-label">Vectors Stored</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-value">{newsStats.status || 'Unknown'}</div>
                      <div className="stat-label">Database Status</div>
                    </div>
                  </div>
                ) : (
                  <div className="loading-stats">Loading news statistics...</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="about-tab">
              <div className="section">
                <h3 className="section-title">About RAG News Chatbot</h3>
                <div className="about-content">
                  <p>
                    This chatbot uses Retrieval-Augmented Generation (RAG) to provide 
                    informed answers about current news and events.
                  </p>
                  
                  <h4>How it works:</h4>
                  <ul>
                    <li>Searches through a database of recent news articles</li>
                    <li>Finds the most relevant content for your question</li>
                    <li>Uses AI to generate comprehensive, contextual answers</li>
                  </ul>

                  <h4>Technology Stack:</h4>
                  <ul>
                    <li><strong>Frontend:</strong> React + SCSS</li>
                    <li><strong>Backend:</strong> Node.js + Express</li>
                    <li><strong>Vector DB:</strong> Qdrant</li>
                    <li><strong>Embeddings:</strong> Jina AI</li>
                    <li><strong>LLM:</strong> Google Gemini</li>
                    <li><strong>Cache:</strong> Redis</li>
                  </ul>

                  <h4>Features:</h4>
                  <ul>
                    <li>Real-time chat with streaming responses</li>
                    <li>Source attribution for all answers</li>
                    <li>Session-based conversation history</li>
                    <li>Dark/light theme support</li>
                  </ul>
                </div>
              </div>

              <div className="section">
                <div className="version-info">
                  <div className="info-item">
                    <span className="info-label">Version:</span>
                    <span className="info-value">1.0.0</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Session ID:</span>
                    <span className="info-value">{sessionId}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;