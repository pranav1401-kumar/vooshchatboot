const express = require('express');
const { qdrantService } = require('../services');

const router = express.Router();

// Get news collection statistics
router.get('/stats', async (req, res) => {
  try {
    const collectionInfo = await qdrantService.getCollectionInfo();
    
    res.json({
      success: true,
      collection: collectionInfo,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error getting news stats:', error);
    res.status(500).json({ 
      error: 'Failed to get news statistics',
      details: error.message 
    });
  }
});

// Get recent articles (basic info without vectors)
router.get('/recent', async (req, res) => {
  try {
    const { limit = 10, hours = 24 } = req.query;
    
    // This would require additional implementation in Qdrant service
    // For now, return a placeholder response
    res.json({
      success: true,
      message: 'Recent articles endpoint - implementation depends on specific Qdrant query capabilities',
      requested: {
        limit: parseInt(limit),
        hours: parseInt(hours)
      }
    });

  } catch (error) {
    console.error('Error getting recent news:', error);
    res.status(500).json({ 
      error: 'Failed to get recent news',
      details: error.message 
    });
  }
});

// Search news by source
router.get('/source/:source', async (req, res) => {
  try {
    const { source } = req.params;
    const { limit = 10 } = req.query;

    if (!source) {
      return res.status(400).json({ error: 'Source parameter is required' });
    }

    // This would require a source-based search implementation
    res.json({
      success: true,
      message: `Source-based search for: ${source}`,
      source,
      limit: parseInt(limit)
    });

  } catch (error) {
    console.error('Error searching by source:', error);
    res.status(500).json({ 
      error: 'Failed to search by source',
      details: error.message 
    });
  }
});

// Trigger manual news ingestion
router.post('/ingest', async (req, res) => {
  try {
    // This would trigger the news ingestion process
    // For security, you might want to add authentication here
    
    res.json({
      success: true,
      message: 'News ingestion triggered',
      note: 'This endpoint would trigger the news ingestion script in a production environment',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error triggering news ingestion:', error);
    res.status(500).json({ 
      error: 'Failed to trigger news ingestion',
      details: error.message 
    });
  }
});

// Health check for news service
router.get('/health', async (req, res) => {
  try {
    const qdrantHealth = await qdrantService.healthCheck();
    
    res.status(qdrantHealth.status === 'healthy' ? 200 : 503).json({
      success: qdrantHealth.status === 'healthy',
      qdrant: qdrantHealth,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('News health check error:', error);
    res.status(503).json({ 
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;