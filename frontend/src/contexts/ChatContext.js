import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import { useSocket } from './SocketContext';
import toast from 'react-hot-toast';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

// Chat reducer for state management
const chatReducer = (state, action) => {
  switch (action.type) {
    case 'SET_MESSAGES':
      return {
        ...state,
        messages: action.payload,
        loading: false
      };

    case 'ADD_MESSAGE':
      // Prevent duplicate messages
      const existingMessage = state.messages.find(msg => 
        msg.id === action.payload.id || 
        (msg.content === action.payload.content && msg.type === action.payload.type && 
         Math.abs(new Date(msg.timestamp) - new Date(action.payload.timestamp)) < 1000)
      );
      
      if (existingMessage) {
        return state; // Don't add duplicate
      }
      
      return {
        ...state,
        messages: [action.payload, ...state.messages],
        loading: false
      };

    case 'UPDATE_MESSAGE':
      return {
        ...state,
        messages: state.messages.map(msg => 
          msg.id === action.payload.id ? { ...msg, ...action.payload } : msg
        )
      };

    case 'SET_TYPING':
      return {
        ...state,
        isTyping: action.payload
      };

    case 'SET_BOT_TYPING':
      return {
        ...state,
        isBotTyping: action.payload
      };

    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload
      };

    case 'SET_STREAMING_MESSAGE':
      return {
        ...state,
        streamingMessage: action.payload
      };

    case 'APPEND_STREAMING_CONTENT':
      return {
        ...state,
        streamingMessage: {
          ...state.streamingMessage,
          content: (state.streamingMessage?.content || '') + action.payload
        }
      };

    case 'CLEAR_MESSAGES':
      return {
        ...state,
        messages: [],
        streamingMessage: null
      };

    case 'SET_STATUS':
      return {
        ...state,
        status: action.payload
      };

    case 'SET_SEARCH_RESULTS':
      return {
        ...state,
        searchResults: action.payload
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        loading: false
      };

    default:
      return state;
  }
};

const initialState = {
  messages: [],
  isTyping: false,
  isBotTyping: false,
  loading: false,
  streamingMessage: null,
  status: null,
  searchResults: [],
  error: null
};

export const ChatProvider = ({ children, sessionId }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const { socket, isConnected, joinSession, sendMessage, clearHistory, sendTyping } = useSocket();
  const eventHandlersRef = useRef({});

  useEffect(() => {
    if (isConnected && sessionId) {
      // Join the session when connected
      joinSession(sessionId);
    }
  }, [isConnected, sessionId, joinSession]);

  useEffect(() => {
    if (!socket) return;

    // Create event handlers
    const handleSessionJoined = (data) => {
      console.log('Session joined:', data);
      dispatch({ type: 'SET_MESSAGES', payload: data.history || [] });
      toast.success('Connected to chat session');
    };

    const handleNewMessage = (message) => {
      console.log('New message received:', message);
      // Add unique ID if missing
      if (!message.id) {
        message.id = Date.now() + Math.random();
      }
      dispatch({ type: 'ADD_MESSAGE', payload: message });
    };

    const handleResponseStart = (data) => {
      console.log('Response started:', data);
      dispatch({ 
        type: 'SET_STREAMING_MESSAGE', 
        payload: { 
          id: data.messageId || Date.now().toString(), 
          content: '', 
          type: 'bot',
          sender: 'assistant',
          timestamp: new Date().toISOString(),
          context: data.context 
        } 
      });
      dispatch({ type: 'SET_BOT_TYPING', payload: false });
    };

    const handleResponseChunk = (data) => {
      dispatch({ type: 'APPEND_STREAMING_CONTENT', payload: data.content });
    };

    const handleResponseComplete = (data) => {
      console.log('Response completed:', data);
      const completedMessage = {
        id: data.messageId || Date.now().toString(),
        content: data.fullResponse,
        type: 'bot',
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        context: data.context
      };
      
      dispatch({ type: 'ADD_MESSAGE', payload: completedMessage });
      dispatch({ type: 'SET_STREAMING_MESSAGE', payload: null });
      dispatch({ type: 'SET_STATUS', payload: null });
    };

    const handleResponseError = (data) => {
      console.error('Response error:', data);
      const errorMessage = {
        id: data.messageId || Date.now().toString(),
        content: data.message || 'Sorry, I encountered an error processing your request.',
        type: 'bot',
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        error: true
      };
      
      dispatch({ type: 'ADD_MESSAGE', payload: errorMessage });
      dispatch({ type: 'SET_STREAMING_MESSAGE', payload: null });
      dispatch({ type: 'SET_BOT_TYPING', payload: false });
      dispatch({ type: 'SET_STATUS', payload: null });
      toast.error('Error generating response');
    };

    const handleBotTyping = (data) => {
      dispatch({ type: 'SET_BOT_TYPING', payload: data.typing });
    };

    const handleUserTyping = (data) => {
      console.log('User typing:', data);
    };

    const handleHistoryCleared = () => {
      dispatch({ type: 'CLEAR_MESSAGES' });
      toast.success('Chat history cleared');
    };

    const handleSearchStatus = (data) => {
      dispatch({ type: 'SET_STATUS', payload: data.status });
    };

    const handleSearchResults = (data) => {
      dispatch({ type: 'SET_SEARCH_RESULTS', payload: data.results });
    };

    const handleError = (error) => {
      console.error('Socket error:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
      toast.error(error.message || 'An error occurred');
    };

    // Store handlers in ref to avoid recreating them
    eventHandlersRef.current = {
      handleSessionJoined,
      handleNewMessage,
      handleResponseStart,
      handleResponseChunk,
      handleResponseComplete,
      handleResponseError,
      handleBotTyping,
      handleUserTyping,
      handleHistoryCleared,
      handleSearchStatus,
      handleSearchResults,
      handleError
    };

    // Register event listeners
    socket.on('session_joined', handleSessionJoined);
    socket.on('new_message', handleNewMessage);
    socket.on('response_start', handleResponseStart);
    socket.on('response_chunk', handleResponseChunk);
    socket.on('response_complete', handleResponseComplete);
    socket.on('response_error', handleResponseError);
    socket.on('bot_typing', handleBotTyping);
    socket.on('user_typing', handleUserTyping);
    socket.on('history_cleared', handleHistoryCleared);
    socket.on('search_status', handleSearchStatus);
    socket.on('search_results', handleSearchResults);
    socket.on('error', handleError);

    // Cleanup event listeners
    return () => {
      const handlers = eventHandlersRef.current;
      socket.off('session_joined', handlers.handleSessionJoined);
      socket.off('new_message', handlers.handleNewMessage);
      socket.off('response_start', handlers.handleResponseStart);
      socket.off('response_chunk', handlers.handleResponseChunk);
      socket.off('response_complete', handlers.handleResponseComplete);
      socket.off('response_error', handlers.handleResponseError);
      socket.off('bot_typing', handlers.handleBotTyping);
      socket.off('user_typing', handlers.handleUserTyping);
      socket.off('history_cleared', handlers.handleHistoryCleared);
      socket.off('search_status', handlers.handleSearchStatus);
      socket.off('search_results', handlers.handleSearchResults);
      socket.off('error', handlers.handleError);
    };
  }, [socket]);

  // Chat actions
  const sendChatMessage = (message) => {
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }

    if (message.length > (process.env.REACT_APP_MAX_MESSAGE_LENGTH || 1000)) {
      toast.error('Message too long');
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_BOT_TYPING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    
    sendMessage(message, sessionId);
  };

  const clearChatHistory = () => {
    clearHistory(sessionId);
  };

  const setTyping = (typing) => {
    dispatch({ type: 'SET_TYPING', payload: typing });
    sendTyping(sessionId, typing);
  };

  const value = {
    ...state,
    sendMessage: sendChatMessage,
    clearHistory: clearChatHistory,
    setTyping,
    sessionId
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};