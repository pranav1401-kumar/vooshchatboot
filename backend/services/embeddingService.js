const axios = require('axios');

class EmbeddingService {
  constructor() {
    this.apiKey = process.env.JINA_API_KEY;
    this.baseUrl = 'https://api.jina.ai/v1/embeddings';
    this.model = 'jina-embeddings-v2-base-en';
  }

  async testConnection() {
    try {
      // Test with a simple text
      await this.generateEmbedding('test connection');
      console.log('Jina Embeddings API connection successful');
    } catch (error) {
      console.error('Jina Embeddings API connection failed:', error.message);
      throw error;
    }
  }

  async generateEmbedding(text) {
    if (!this.apiKey) {
      throw new Error('JINA_API_KEY not configured');
    }

    try {
      const response = await axios.post(
        this.baseUrl,
        {
          model: this.model,
          input: [text]
          // Removed input_type and encoding_format as they're not supported
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      if (response.data && response.data.data && response.data.data.length > 0) {
        return response.data.data[0].embedding;
      } else {
        throw new Error('Invalid response format from Jina API');
      }
    } catch (error) {
      console.error('Error generating embedding:', error.message);
      
      if (error.response) {
        console.error('API Error:', error.response.data);
        throw new Error(`Jina API Error: ${error.response.data.message || error.response.statusText}`);
      } else if (error.request) {
        throw new Error('Network error: Unable to reach Jina API');
      } else {
        throw error;
      }
    }
  }

  async generateBatchEmbeddings(texts, batchSize = 10) {
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new Error('Texts must be a non-empty array');
    }

    const embeddings = [];
    
    // Process in batches to avoid API limits
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      console.log(`Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(texts.length/batchSize)}`);
      
      try {
        const response = await axios.post(
          this.baseUrl,
          {
            model: this.model,
            input: batch
            // Removed input_type and encoding_format
          },
          {
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 60000 // 60 second timeout for batch requests
          }
        );

        if (response.data && response.data.data) {
          embeddings.push(...response.data.data.map(item => item.embedding));
        }

        // Rate limiting - wait 1 second between batches
        if (i + batchSize < texts.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`Error processing batch starting at index ${i}:`, error.message);
        throw error;
      }
    }

    return embeddings;
  }

  async generateQueryEmbedding(query) {
    // Both queries and documents use the same method now
    return await this.generateEmbedding(query);
  }

  async generateDocumentEmbedding(document) {
    // Preprocess document text
    const cleanText = this.preprocessText(document);
    return await this.generateEmbedding(cleanText);
  }

  preprocessText(text) {
    if (!text || typeof text !== 'string') {
      return '';
    }

    return text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .trim()
      .substring(0, 8000); // Limit length to avoid API limits
  }

  // Utility function to calculate cosine similarity (for testing)
  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) {
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  // Health check
  async healthCheck() {
    try {
      await this.generateEmbedding('health check test');
      return { 
        status: 'healthy', 
        model: this.model,
        hasApiKey: !!this.apiKey 
      };
    } catch (error) {
      return { 
        status: 'unhealthy', 
        error: error.message,
        hasApiKey: !!this.apiKey 
      };
    }
  }
}

module.exports = new EmbeddingService();