const redisService = require('./redisService');
const qdrantService = require('./qdrantService');
const embeddingService = require('./embeddingService');
const geminiService = require('./geminiService');

async function initializeServices() {
  console.log('🔧 Initializing services...');
  
  try {
    // Initialize Redis
    await redisService.connect();
    console.log('✅ Redis connected');
    
    // Initialize Qdrant
    await qdrantService.initialize();
    console.log('✅ Qdrant initialized');
    
    // Test embedding service
    await embeddingService.testConnection();
    console.log('✅ Embedding service connected');
    
    // Test Gemini service
    await geminiService.testConnection();
    console.log('✅ Gemini service connected');
    
    console.log('🎉 All services initialized successfully');
  } catch (error) {
    console.error('❌ Service initialization failed:', error);
    throw error;
  }
}

module.exports = {
  initializeServices,
  redisService,
  qdrantService,
  embeddingService,
  geminiService
};