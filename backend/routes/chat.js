const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { redisService, qdrantService, embeddingService, geminiService } = require('../services');

const router = express.Router();

// Send a message and get AI response
router.post('/message', async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({ 
        error: 'Message and sessionId are required' 
      });
    }

    // Ensure session exists
    let session = await redisService.getSession(sessionId);
    if (!session) {
      session = await redisService.createSession(sessionId);
    }

    // Add user message to history
    await redisService.addMessage(sessionId, {
      type: 'user',
      content: message,
      sender: 'user'
    });

    // Check cache for similar queries
    const cachedResult = await redisService.getCachedSearchResult(message);
    if (cachedResult) {
      console.log('Using cached search result');
      
      const response = await geminiService.answerQuestion(
        message, 
        cachedResult.context,
        await redisService.getChatHistory(sessionId, 5)
      );

      // Add bot response to history
      const botMessage = await redisService.addMessage(sessionId, {
        type: 'bot',
        content: response,
        sender: 'assistant',
        context: cachedResult.context,
        fromCache: true
      });

      return res.json({
        success: true,
        response: response,
        messageId: botMessage.id,
        context: cachedResult.context,
        cached: true
      });
    }

    // Generate embedding for the query
    const queryEmbedding = await embeddingService.generateQueryEmbedding(message);

    // Search for relevant articles
    const searchResults = await qdrantService.searchWithMetadata(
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

    // Generate response using Gemini
    const response = await geminiService.answerQuestion(
      message, 
      searchResults,
      await redisService.getChatHistory(sessionId, 5)
    );

    // Add bot response to history
    const botMessage = await redisService.addMessage(sessionId, {
      type: 'bot',
      content: response,
      sender: 'assistant',
      context: searchResults,
      fromCache: false
    });

    res.json({
      success: true,
      response: response,
      messageId: botMessage.id,
      context: searchResults,
      cached: false
    });

  } catch (error) {
    console.error('Error in chat message:', error);
    res.status(500).json({ 
      error: 'Failed to process message',
      details: error.message 
    });
  }
});

// Stream a message response (for real-time typing effect)
router.post('/stream', async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({ 
        error: 'Message and sessionId are required' 
      });
    }

    // Set up SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    // Ensure session exists
    let session = await redisService.getSession(sessionId);
    if (!session) {
      session = await redisService.createSession(sessionId);
    }

    // Add user message to history
    await redisService.addMessage(sessionId, {
      type: 'user',
      content: message,
      sender: 'user'
    });

    // Send initial status
    res.write(`data: ${JSON.stringify({ type: 'status', message: 'Processing query...' })}\n\n`);

    try {
      // Check cache first
      const cachedResult = await redisService.getCachedSearchResult(message);
      let searchResults;

      if (cachedResult) {
        searchResults = cachedResult.context;
        res.write(`data: ${JSON.stringify({ type: 'status', message: 'Using cached results...' })}\n\n`);
      } else {
        res.write(`data: ${JSON.stringify({ type: 'status', message: 'Searching news articles...' })}\n\n`);
        
        // Generate embedding and search
        const queryEmbedding = await embeddingService.generateQueryEmbedding(message);
        searchResults = await qdrantService.searchWithMetadata(queryEmbedding, 5, 0.7);
        
        // Cache results
        await redisService.cacheSearchResult(message, {
          query: message,
          context: searchResults,
          timestamp: new Date().toISOString()
        }, 300);
      }

      res.write(`data: ${JSON.stringify({ type: 'status', message: 'Generating response...' })}\n\n`);

      // Generate streaming response
      const stream = await geminiService.generateStreamingResponse(
        message, 
        searchResults,
        { temperature: 0.7 }
      );

      let fullResponse = '';
      
      for await (const chunk of stream) {
        const chunkText = chunk.text();
        fullResponse += chunkText;
        
        res.write(`data: ${JSON.stringify({ 
          type: 'chunk', 
          content: chunkText 
        })}\n\n`);
      }

      // Add complete response to history
      const botMessage = await redisService.addMessage(sessionId, {
        type: 'bot',
        content: fullResponse,
        sender: 'assistant',
        context: searchResults,
        fromCache: !!cachedResult
      });

      // Send completion event
      res.write(`data: ${JSON.stringify({ 
        type: 'complete', 
        messageId: botMessage.id,
        context: searchResults
      })}\n\n`);

    } catch (streamError) {
      console.error('Streaming error:', streamError);
      res.write(`data: ${JSON.stringify({ 
        type: 'error', 
        message: 'Failed to generate response' 
      })}\n\n`);
    }

    res.end();

  } catch (error) {
    console.error('Error in stream endpoint:', error);
    res.status(500).json({ 
      error: 'Failed to process streaming message',
      details: error.message 
    });
  }
});

// Get chat history for a session
router.get('/history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50 } = req.query;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const history = await redisService.getChatHistory(sessionId, parseInt(limit));
    const session = await redisService.getSession(sessionId);

    res.json({
      success: true,
      sessionId,
      session,
      messages: history,
      totalMessages: history.length
    });

  } catch (error) {
    console.error('Error getting chat history:', error);
    res.status(500).json({ 
      error: 'Failed to get chat history',
      details: error.message 
    });
  }
});

// Search news articles directly
router.post('/search', async (req, res) => {
  try {
    const { query, limit = 5, minScore = 0.7 } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Generate embedding for the query
    const queryEmbedding = await embeddingService.generateQueryEmbedding(query);

    // Search for relevant articles
    const searchResults = await qdrantService.searchWithMetadata(
      queryEmbedding, 
      parseInt(limit),
      parseFloat(minScore)
    );

    res.json({
      success: true,
      query,
      results: searchResults,
      totalResults: searchResults.length
    });

  } catch (error) {
    console.error('Error in search:', error);
    res.status(500).json({ 
      error: 'Failed to search articles',
      details: error.message 
    });
  }
});

// Health check for chat service
router.get('/health', async (req, res) => {
  try {
    const redisHealth = await redisService.healthCheck();
    const qdrantHealth = await qdrantService.healthCheck();
    const embeddingHealth = await embeddingService.healthCheck();
    const geminiHealth = await geminiService.healthCheck();

    const allHealthy = [redisHealth, qdrantHealth, embeddingHealth, geminiHealth]
      .every(health => health.status === 'healthy');

    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'healthy' : 'unhealthy',
      services: {
        redis: redisHealth,
        qdrant: qdrantHealth,
        embedding: embeddingHealth,
        gemini: geminiHealth
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({ 
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;