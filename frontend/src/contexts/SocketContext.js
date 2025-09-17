import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);

  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
    
    console.log('Connecting to socket server:', socketUrl);
    
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      maxReconnectionAttempts: 5
    });

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setIsConnected(true);
      setConnectionError(null);
      toast.success('Connected to chat server');
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect
        toast.error('Disconnected from server');
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnectionError(error.message);
      setIsConnected(false);
      toast.error('Failed to connect to chat server');
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
      setIsConnected(true);
      setConnectionError(null);
      toast.success('Reconnected to chat server');
    });

    newSocket.on('reconnect_error', (error) => {
      console.error('Socket reconnection error:', error);
      setConnectionError(error.message);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('Socket reconnection failed');
      toast.error('Unable to reconnect to chat server');
    });

    // Error handling
    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
      toast.error('Chat error: ' + error.message);
    });

    setSocket(newSocket);

    // Cleanup on unmount
    return () => {
      console.log('Cleaning up socket connection');
      newSocket.close();
    };
  }, []);

  // Socket helper functions
  const emit = (event, data) => {
    if (socket && isConnected) {
      socket.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit:', event);
      toast.error('Not connected to chat server');
    }
  };

  const on = (event, callback) => {
    if (socket) {
      socket.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  };

  const joinSession = (sessionId) => {
    if (socket && isConnected) {
      console.log('Joining session:', sessionId);
      socket.emit('join_session', { sessionId });
    }
  };

  const sendMessage = (message, sessionId) => {
    if (socket && isConnected) {
      console.log('Sending message:', message);
      socket.emit('send_message', { message, sessionId });
    } else {
      toast.error('Cannot send message: not connected');
    }
  };

  const clearHistory = (sessionId) => {
    if (socket && isConnected) {
      console.log('Clearing history for session:', sessionId);
      socket.emit('clear_history', { sessionId });
    } else {
      toast.error('Cannot clear history: not connected');
    }
  };

  const sendTyping = (sessionId, typing) => {
    if (socket && isConnected) {
      socket.emit('typing', { sessionId, typing });
    }
  };

  const searchNews = (query, options = {}) => {
    if (socket && isConnected) {
      socket.emit('search_news', { query, ...options });
    } else {
      toast.error('Cannot search: not connected');
    }
  };

  const value = {
    socket,
    isConnected,
    connectionError,
    emit,
    on,
    off,
    joinSession,
    sendMessage,
    clearHistory,
    sendTyping,
    searchNews
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};