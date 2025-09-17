import React, { useEffect, useRef } from 'react';
import Message from './Message';
import TypingIndicator from './TypingIndicator';
import StreamingMessage from './StreamingMessage';
import './MessageList.scss';

const MessageList = ({ messages, streamingMessage, isBotTyping }) => {
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const scrollToBottom = () => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ 
          behavior: 'smooth',
          block: 'end'
        });
      }
    };

    // Delay scroll to allow for DOM updates
    const timeoutId = setTimeout(scrollToBottom, 100);
    
    return () => clearTimeout(timeoutId);
  }, [messages, streamingMessage, isBotTyping]);

  // Handle scroll behavior for better UX
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isUserScrolling = false;
    let scrollTimeout;

    const handleScroll = () => {
      isUserScrolling = true;
      clearTimeout(scrollTimeout);
      
      scrollTimeout = setTimeout(() => {
        const { scrollTop, scrollHeight, clientHeight } = container;
        const isAtBottom = scrollTop + clientHeight >= scrollHeight - 50;
        
        if (isAtBottom) {
          isUserScrolling = false;
        }
      }, 150);
    };

    container.addEventListener('scroll', handleScroll);
    
    return () => {
      container.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, []);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const minutes = Math.floor((now - date) / (1000 * 60));
      return minutes <= 0 ? 'just now' : `${minutes}m ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const groupMessagesByDate = (messages) => {
    const groups = [];
    let currentGroup = null;

    messages.forEach((message, index) => {
      const messageDate = new Date(message.timestamp).toDateString();
      
      if (!currentGroup || currentGroup.date !== messageDate) {
        currentGroup = {
          date: messageDate,
          messages: [message]
        };
        groups.push(currentGroup);
      } else {
        currentGroup.messages.push(message);
      }
    });

    return groups;
  };

  const messageGroups = groupMessagesByDate([...messages].reverse());

  return (
    <div className="message-list" ref={containerRef}>
      <div className="messages-container">
        {messageGroups.map((group, groupIndex) => (
          <div key={groupIndex} className="message-group">
            <div className="date-separator">
              <span className="date-label">
                {new Date(group.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
            
            {group.messages.map((message, messageIndex) => {
              const prevMessage = messageIndex > 0 ? group.messages[messageIndex - 1] : null;
              const nextMessage = messageIndex < group.messages.length - 1 ? group.messages[messageIndex + 1] : null;
              
              // Group consecutive messages from the same sender
              const isGrouped = prevMessage && prevMessage.sender === message.sender;
              const isLastInGroup = !nextMessage || nextMessage.sender !== message.sender;
              
              return (
                <Message
                  key={message.id}
                  message={message}
                  timestamp={formatTimestamp(message.timestamp)}
                  isGrouped={isGrouped}
                  isLastInGroup={isLastInGroup}
                />
              );
            })}
          </div>
        ))}

        {/* Streaming message */}
        {streamingMessage && (
          <StreamingMessage
            message={streamingMessage}
            timestamp="now"
          />
        )}

        {/* Typing indicator */}
        {isBotTyping && !streamingMessage && (
          <TypingIndicator />
        )}

        {/* Empty state for when scrolled to bottom */}
        <div ref={messagesEndRef} className="messages-end" />
      </div>
    </div>
  );
};

export default MessageList;