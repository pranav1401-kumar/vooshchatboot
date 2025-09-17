require('dotenv').config();
const { initializeServices } = require('../services');

async function setup() {
  console.log('🔧 Setting up RAG News Chatbot Backend...\n');

  try {
    // Check environment variables
    console.log('📋 Checking environment variables...');
    
    const requiredVars = [
      'GEMINI_API_KEY',
      'JINA_API_KEY'
    ];

    const optionalVars = [
      'REDIS_URL',
      'QDRANT_URL',
      'RSS_FEEDS'
    ];

    let missingRequired = [];
    
    requiredVars.forEach(varName => {
      if (!process.env[varName]) {
        missingRequired.push(varName);
      } else {
        console.log(`✅ ${varName}: Set`);
      }
    });

    optionalVars.forEach(varName => {
      if (process.env[varName]) {
        console.log(`✅ ${varName}: Set`);
      } else {
        console.log(`⚠️  ${varName}: Using default`);
      }
    });

    if (missingRequired.length > 0) {
      console.log('\n❌ Missing required environment variables:');
      missingRequired.forEach(varName => {
        console.log(`   - ${varName}`);
      });
      console.log('\nPlease set these variables in your .env file and try again.');
      process.exit(1);
    }

    console.log('\n🚀 Initializing services...');
    
    // Initialize all services
    await initializeServices();

    console.log('\n📊 Service Status Check...');
    
    // Import services after initialization
    const { redisService, qdrantService, embeddingService, geminiService } = require('../services');
    
    // Health checks
    const redisHealth = await redisService.healthCheck();
    const qdrantHealth = await qdrantService.healthCheck();
    const embeddingHealth = await embeddingService.healthCheck();
    const geminiHealth = await geminiService.healthCheck();

    console.log(`Redis: ${redisHealth.status === 'healthy' ? '✅' : '❌'} ${redisHealth.status}`);
    console.log(`Qdrant: ${qdrantHealth.status === 'healthy' ? '✅' : '❌'} ${qdrantHealth.status}`);
    console.log(`Embeddings: ${embeddingHealth.status === 'healthy' ? '✅' : '❌'} ${embeddingHealth.status}`);
    console.log(`Gemini: ${geminiHealth.status === 'healthy' ? '✅' : '❌'} ${geminiHealth.status}`);

    // Check if collection has data
    const collectionInfo = await qdrantService.getCollectionInfo();
    console.log(`\n📰 News Collection Status:`);
    console.log(`   Points: ${collectionInfo.pointsCount || 0}`);
    console.log(`   Vectors: ${collectionInfo.vectorsCount || 0}`);

    if ((collectionInfo.pointsCount || 0) === 0) {
      console.log('\n📝 No news articles found in the database.');
      console.log('To ingest news articles, run: npm run ingest');
    }

    console.log('\n🎉 Setup completed successfully!');
    console.log('\n🚀 To start the server, run: npm start');
    console.log('🔧 To start in development mode, run: npm run dev');

  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error('Please check your configuration and try again.');
    process.exit(1);
  }
}

// Run setup
setup();