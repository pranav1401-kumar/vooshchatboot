require('dotenv').config();
const { qdrantService, embeddingService } = require('../services');

async function resetDatabase() {
  console.log('🗑️  Resetting Qdrant database...');
  
  try {
    // Initialize services
    await qdrantService.initialize();
    
    // Delete existing collection
    try {
      await qdrantService.deleteCollection();
      console.log('✅ Deleted existing collection');
    } catch (error) {
      console.log('Collection did not exist or could not be deleted');
    }
    
    // Test embedding service to get correct dimensions
    console.log('🔍 Testing embedding service...');
    const testEmbedding = await embeddingService.generateEmbedding('test');
    const vectorSize = testEmbedding.length;
    console.log(`📏 Detected vector size: ${vectorSize}`);
    
    // Recreate collection with correct dimensions
    await qdrantService.recreateCollectionWithNewVectorSize(vectorSize);
    console.log('✅ Collection recreated successfully');
    
    console.log('🎉 Database reset complete!');
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    throw error;
  }
}

// Run reset
resetDatabase().catch(console.error);