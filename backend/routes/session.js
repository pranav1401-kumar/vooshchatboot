const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { redisService } = require('../services');

const router = express.Router();

// Create a new session
router.post('/create', async (req, res) => {
  try {
    const sessionId = uuidv4();
    const session = await redisService.createSession(sessionId);

    res.json({
      success: true,
      sessionId,
      session,
      message: 'Session created successfully'
    });

  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ 
      error: 'Failed to create session',
      details: error.message 
    });
  }
});

// Get session info
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const session = await redisService.getSession(sessionId);
    
    if (!session) {
      return res.status(404).json({ 
        error: 'Session not found',
        sessionId 
      });
    }

    // Get message count
    const history = await redisService.getChatHistory(sessionId, 1);
    
    res.json({
      success: true,
      sessionId,
      session: {
        ...session,
        hasMessages: history.length > 0
      }
    });

  } catch (error) {
    console.error('Error getting session:', error);
    res.status(500).json({ 
      error: 'Failed to get session',
      details: error.message 
    });
  }
});

// Clear session history
router.delete('/:sessionId/history', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    // Check if session exists
    const session = await redisService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ 
        error: 'Session not found',
        sessionId 
      });
    }

    // Clear chat history
    await redisService.clearChatHistory(sessionId);

    res.json({
      success: true,
      sessionId,
      message: 'Chat history cleared successfully'
    });

  } catch (error) {
    console.error('Error clearing session history:', error);
    res.status(500).json({ 
      error: 'Failed to clear session history',
      details: error.message 
    });
  }
});

// Delete entire session
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    // Clear history and session data
    await redisService.clearChatHistory(sessionId);
    await redisService.del(`session:${sessionId}`);

    res.json({
      success: true,
      sessionId,
      message: 'Session deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ 
      error: 'Failed to delete session',
      details: error.message 
    });
  }
});

// Update session activity
router.put('/:sessionId/activity', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const session = await redisService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ 
        error: 'Session not found',
        sessionId 
      });
    }

    // Update last activity
    await redisService.updateSession(sessionId, {
      lastActivity: new Date().toISOString()
    });

    res.json({
      success: true,
      sessionId,
      message: 'Session activity updated'
    });

  } catch (error) {
    console.error('Error updating session activity:', error);
    res.status(500).json({ 
      error: 'Failed to update session activity',
      details: error.message 
    });
  }
});

// Get session statistics
router.get('/:sessionId/stats', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const session = await redisService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ 
        error: 'Session not found',
        sessionId 
      });
    }

    const history = await redisService.getChatHistory(sessionId);
    
    // Calculate statistics
    const userMessages = history.filter(msg => msg.type === 'user').length;
    const botMessages = history.filter(msg => msg.type === 'bot').length;
    const totalMessages = history.length;
    
    const firstMessage = history.length > 0 ? history[history.length - 1] : null;
    const lastMessage = history.length > 0 ? history[0] : null;

    res.json({
      success: true,
      sessionId,
      stats: {
        totalMessages,
        userMessages,
        botMessages,
        createdAt: session.createdAt,
        lastActivity: session.lastActivity,
        firstMessage: firstMessage ? firstMessage.timestamp : null,
        lastMessage: lastMessage ? lastMessage.timestamp : null,
        sessionDuration: session.lastActivity && session.createdAt 
          ? new Date(session.lastActivity) - new Date(session.createdAt)
          : 0
      }
    });

  } catch (error) {
    console.error('Error getting session stats:', error);
    res.status(500).json({ 
      error: 'Failed to get session statistics',
      details: error.message 
    });
  }
});

// Validate session ID
router.post('/validate', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const session = await redisService.getSession(sessionId);
    const isValid = !!session;

    res.json({
      success: true,
      sessionId,
      valid: isValid,
      session: isValid ? session : null
    });

  } catch (error) {
    console.error('Error validating session:', error);
    res.status(500).json({ 
      error: 'Failed to validate session',
      details: error.message 
    });
  }
});

module.exports = router;