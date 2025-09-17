import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check, User, Bot, ExternalLink, Clock } from 'lucide-react';
import './Message.scss';

const Message = ({ message, timestamp, isGrouped, isLastInGroup }) => {
  const [copied, setCopied] = useState(false);
  const [showContext, setShowContext] = useState(false);
  
  const isUser = message.type === 'user' || message.sender === 'user';
  const isBot = message.type === 'bot' || message.sender === 'assistant';
  const hasContext = message.context && message.context.length > 0;

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  // Fixed date formatting function
  const formatTimestamp = (timestamp) => {
    if (timestamp === 'now') return 'now';
    
    try {
      // Handle different timestamp formats
      let date;
      
      if (!timestamp) {
        return 'now';
      }
      
      // If it's already a Date object
      if (timestamp instanceof Date) {
        date = timestamp;
      } 
      // If it's a string or number
      else {
        date = new Date(timestamp);
      }
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        console.warn('Invalid timestamp:', timestamp);
        return 'now';
      }
      
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    } catch (error) {
      console.warn('Error formatting timestamp:', error);
      return 'now';
    }
  };

  // Fixed date formatting for context articles
  const formatArticleDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Unknown date';
      }
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.warn('Error formatting article date:', error);
      return 'Unknown date';
    }
  };

  const CodeBlock = ({ node, inline, className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    
    if (!inline && language) {
      return (
        <div className="code-block-wrapper">
          <div className="code-block-header">
            <span className="language-label">{language}</span>
            <button
              className="copy-button"
              onClick={() => copyToClipboard(String(children).replace(/\n$/, ''))}
              title="Copy code"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <SyntaxHighlighter
            style={document.documentElement.getAttribute('data-theme') === 'dark' ? oneDark : oneLight}
            language={language}
            PreTag="div"
            {...props}
          >
            {String(children).replace(/\n$/, '')}
          </SyntaxHighlighter>
        </div>
      );
    }
    
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  };

  const LinkRenderer = ({ href, children }) => (
    <a 
      href={href} 
      target="_blank" 
      rel="noopener noreferrer"
      className="message-link"
    >
      {children}
      <ExternalLink size={12} />
    </a>
  );

  return (
    <div className={`message ${isUser ? 'user' : 'bot'} ${isGrouped ? 'grouped' : ''} ${message.error ? 'error' : ''}`}>
      <div className="message-wrapper">
        {!isGrouped && (
          <div className="message-avatar">
            {isUser ? <User size={16} /> : <Bot size={16} />}
          </div>
        )}
        
        <div className="message-content">
          {!isGrouped && (
            <div className="message-header">
              <span className="message-sender">
                {isUser ? 'You' : 'AI Assistant'}
              </span>
              {message.fromCache && (
                <span className="cache-indicator" title="Response from cache">
                  ⚡
                </span>
              )}
            </div>
          )}
          
          <div className="message-body">
            {isUser ? (
              <div className="user-message">
                {message.content}
              </div>
            ) : (
              <div className="bot-message">
                <ReactMarkdown
                  components={{
                    code: CodeBlock,
                    a: LinkRenderer,
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>

          {isLastInGroup && (
            <div className="message-footer">
              <div className="message-actions">
                {!isUser && (
                  <button
                    className="action-button"
                    onClick={() => copyToClipboard(message.content)}
                    title="Copy message"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
                
                {hasContext && (
                  <button
                    className="action-button"
                    onClick={() => setShowContext(!showContext)}
                    title="Show sources"
                  >
                    Sources ({message.context.length})
                  </button>
                )}
              </div>
              
              <div className="message-timestamp">
                <Clock size={12} />
                {formatTimestamp(timestamp)}
              </div>
            </div>
          )}

          {/* Context/Sources section */}
          {showContext && hasContext && (
            <div className="message-context">
              <div className="context-header">
                <h4>Sources</h4>
                <button 
                  className="close-context"
                  onClick={() => setShowContext(false)}
                >
                  ×
                </button>
              </div>
              <div className="context-list">
                {message.context.map((article, index) => (
                  <div key={index} className="context-item">
                    <div className="context-item-header">
                      <h5 className="context-title">{article.title}</h5>
                      <span className="relevance-score">
                        {(article.relevanceScore * 100).toFixed(0)}% match
                      </span>
                    </div>
                    <div className="context-meta">
                      <span className="context-source">{article.source}</span>
                      {article.publishedAt && (
                        <span className="context-date">
                          {formatArticleDate(article.publishedAt)}
                        </span>
                      )}
                    </div>
                    {article.summary && (
                      <p className="context-summary">{article.summary}</p>
                    )}
                    {article.url && (
                      <a 
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="context-link"
                      >
                        Read full article <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Message;