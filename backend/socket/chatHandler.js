const { redisService, qdrantService, embeddingService, geminiService } = require('../services');

function handleSocketConnection(socket, io) {
  console.log(`Client connected: ${socket.id}`);

  // Join a session room
  socket.on('join_session', async (data) => {
    try {
      const { sessionId } = data;
      
      if (!sessionId) {
        socket.emit('error', { message: 'Session ID is required' });
        return;
      }

      // Ensure session exists
      let session = await redisService.getSession(sessionId);
      if (!session) {
        session = await redisService.createSession(sessionId);
      }

      // Join the session room
      socket.join(sessionId);
      socket.sessionId = sessionId;

      // Send session info and chat history
      const history = await redisService.getChatHistory(sessionId, 50);
      
      socket.emit('session_joined', {
        sessionId,
        session,
        history
      });

      console.log(`Client ${socket.id} joined session: ${sessionId}`);

    } catch (error) {
      console.error('Error joining session:', error);
      socket.emit('error', { message: 'Failed to join session' });
    }
  });

  // Handle new messages
  socket.on('send_message', async (data) => {
    try {
      const { message, sessionId } = data;

      if (!message || !sessionId) {
        socket.emit('error', { message: 'Message and sessionId are required' });
        return;
      }

      // Ensure session exists
      let session = await redisService.getSession(sessionId);
      if (!session) {
        session = await redisService.createSession(sessionId);
      }

      // Add user message to history
      const userMessage = await redisService.addMessage(sessionId, {
        type: 'user',
        content: message,
        sender: 'user'
      });

      // Broadcast user message to session room
      io.to(sessionId).emit('new_message', userMessage);

      // Emit typing indicator
      socket.to(sessionId).emit('bot_typing', { typing: true });

      try {
        // Check cache for similar queries
        const cachedResult = await redisService.getCachedSearchResult(message);
        let searchResults;

        if (cachedResult) {
          searchResults = cachedResult.context;
          socket.emit('search_status', { 
            status: 'Using cached results',
            cached: true 
          });
        } else {
          socket.emit('search_status', { 
            status: 'Searching news articles...',
            cached: false 
          });

          // Generate embedding for the query
          const queryEmbedding = await embeddingService.generateQueryEmbedding(message);

          // Search for relevant articles
          searchResults = await qdrantService.searchWithMetadata(
            queryEmbedding, 
            5, // top 5 results
            0.7 // minimum relevance score
          );

          // Cache the search results
          await redisService.cacheSearchResult(message, {
            query: message,
            context: searchResults,
            timestamp: new Date().toISOString()
          }, 300); // 5 minutes cache
        }

        socket.emit('search_status', { 
          status: 'Generating response...',
          resultsFound: searchResults.length 
        });

        // Generate streaming response
        const stream = await geminiService.generateStreamingResponse(
          message, 
          searchResults,
          { temperature: 0.7 }
        );

        let fullResponse = '';
        
        // Start streaming response
        socket.emit('response_start', {
          messageId: Date.now().toString(),
          context: searchResults
        });

        for await (const chunk of stream) {
          const chunkText = chunk.text();
          fullResponse += chunkText;
          
          // Emit chunk to client
          socket.emit('response_chunk', { content: chunkText });
        }

        // Add complete response to history
        const botMessage = await redisService.addMessage(sessionId, {
          type: 'bot',
          content: fullResponse,
          sender: 'assistant',
          context: searchResults,
          fromCache: !!cachedResult
        });

        // Emit completion
        socket.emit('response_complete', {
          messageId: botMessage.id,
          fullResponse,
          context: searchResults
        });

        // Broadcast bot message to session room
        io.to(sessionId).emit('new_message', botMessage);

      } catch (aiError) {
        console.error('AI processing error:', aiError);
        
        // Fallback response
        const errorResponse = "I apologize, but I'm having trouble processing your request right now. Please try again.";
        
        const botMessage = await redisService.addMessage(sessionId, {
          type: 'bot',
          content: errorResponse,
          sender: 'assistant',
          error: true
        });

        socket.emit('response_error', { 
          message: errorResponse,
          messageId: botMessage.id 
        });

        io.to(sessionId).emit('new_message', botMessage);
      }

      // Stop typing indicator
      socket.to(sessionId).emit('bot_typing', { typing: false });

    } catch (error) {
      console.error('Error handling message:', error);
      socket.emit('error', { message: 'Failed to process message' });
      socket.to(sessionId).emit('bot_typing', { typing: false });
    }
  });

  // Handle clear chat history
  socket.on('clear_history', async (data) => {
    try {
      const { sessionId } = data;

      if (!sessionId) {
        socket.emit('error', { message: 'Session ID is required' });
        return;
      }

      await redisService.clearChatHistory(sessionId);
      
      // Notify all clients in the session
      io.to(sessionId).emit('history_cleared', { sessionId });

      console.log(`Chat history cleared for session: ${sessionId}`);

    } catch (error) {
      console.error('Error clearing history:', error);
      socket.emit('error', { message: 'Failed to clear chat history' });
    }
  });

  // Handle typing indicators
  socket.on('typing', (data) => {
    const { sessionId, typing } = data;
    if (sessionId) {
      socket.to(sessionId).emit('user_typing', { 
        userId: socket.id, 
        typing 
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    
    if (socket.sessionId) {
      socket.to(socket.sessionId).emit('user_disconnected', { 
        userId: socket.id 
      });
    }
  });

  // Handle session activity update
  socket.on('update_activity', async (data) => {
    try {
      const { sessionId } = data;
      
      if (sessionId) {
        await redisService.updateSession(sessionId, {
          lastActivity: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error updating activity:', error);
    }
  });

  // Handle get chat history
  socket.on('get_history', async (data) => {
    try {
      const { sessionId, limit = 50 } = data;

      if (!sessionId) {
        socket.emit('error', { message: 'Session ID is required' });
        return;
      }

      const history = await redisService.getChatHistory(sessionId, limit);
      const session = await redisService.getSession(sessionId);

      socket.emit('chat_history', {
        sessionId,
        session,
        history,
        totalMessages: history.length
      });

    } catch (error) {
      console.error('Error getting chat history:', error);
      socket.emit('error', { message: 'Failed to get chat history' });
    }
  });

  // Handle search request
  socket.on('search_news', async (data) => {
    try {
      const { query, limit = 5, minScore = 0.7 } = data;

      if (!query) {
        socket.emit('error', { message: 'Search query is required' });
        return;
      }

      // Generate embedding for the query
      const queryEmbedding = await embeddingService.generateQueryEmbedding(query);

      // Search for relevant articles
      const searchResults = await qdrantService.searchWithMetadata(
        queryEmbedding, 
        parseInt(limit),
        parseFloat(minScore)
      );

      socket.emit('search_results', {
        query,
        results: searchResults,
        totalResults: searchResults.length
      });

    } catch (error) {
      console.error('Error in news search:', error);
      socket.emit('error', { message: 'Failed to search news articles' });
    }
  });
}

module.exports = { handleSocketConnection };