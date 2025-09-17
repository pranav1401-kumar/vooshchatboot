const { QdrantClient } = require('@qdrant/js-client-rest');

class QdrantService {
  constructor() {
    this.client = null;
    this.collectionName = 'news_articles';
    this.vectorSize = 768; // Default for most embedding models
  }

  async initialize() {
    try {
      const url = process.env.QDRANT_URL || 'http://localhost:6333';
      const apiKey = process.env.QDRANT_API_KEY || undefined;

      this.client = new QdrantClient({
        url,
        apiKey
      });

      // Test connection
      await this.client.getCollections();
      console.log('Qdrant client initialized');

      // Ensure collection exists
      await this.ensureCollection();
    } catch (error) {
      console.error('Qdrant initialization failed:', error);
      throw error;
    }
  }

  async ensureCollection() {
    try {
      // Check if collection exists
      const collections = await this.client.getCollections();
      const collectionExists = collections.collections.some(
        col => col.name === this.collectionName
      );

      if (!collectionExists) {
        console.log(`Creating collection: ${this.collectionName}`);
        console.log(`Using vector size: ${this.vectorSize}`);
        
        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: this.vectorSize,
            distance: 'Cosine'
          },
          optimizers_config: {
            default_segment_number: 2
          },
          replication_factor: 1
        });
        console.log(`Collection ${this.collectionName} created successfully`);
      } else {
        console.log(`Collection ${this.collectionName} already exists`);
        
        // Get collection info to verify vector size
        try {
          const collectionInfo = await this.client.getCollection(this.collectionName);
          const actualVectorSize = collectionInfo.config.params.vectors.size;
          
          if (actualVectorSize !== this.vectorSize) {
            console.warn(`Warning: Expected vector size ${this.vectorSize}, but collection has ${actualVectorSize}`);
            this.vectorSize = actualVectorSize; // Adapt to existing collection
          }
        } catch (error) {
          console.log('Could not get collection info, proceeding with default vector size');
        }
      }
    } catch (error) {
      console.error('Error ensuring collection:', error);
      throw error;
    }
  }

  // MISSING FUNCTION - Now added
  async recreateCollectionWithNewVectorSize(newVectorSize) {
    try {
      console.log(`Recreating collection with vector size: ${newVectorSize}`);
      
      // Delete existing collection
      try {
        await this.client.deleteCollection(this.collectionName);
        console.log(`Deleted existing collection: ${this.collectionName}`);
      } catch (error) {
        console.log('Collection did not exist or could not be deleted:', error.message);
      }

      // Update vector size
      this.vectorSize = newVectorSize;

      // Create new collection
      await this.client.createCollection(this.collectionName, {
        vectors: {
          size: this.vectorSize,
          distance: 'Cosine'
        },
        optimizers_config: {
          default_segment_number: 2
        },
        replication_factor: 1
      });
      
      console.log(`Collection ${this.collectionName} recreated with vector size ${this.vectorSize}`);
    } catch (error) {
      console.error('Error recreating collection:', error);
      throw error;
    }
  }

  async upsertPoints(points) {
    try {
      // Validate vector dimensions
      if (points.length > 0 && points[0].vector) {
        const firstVectorSize = points[0].vector.length;
        if (firstVectorSize !== this.vectorSize) {
          console.log(`Detected vector size mismatch. Expected: ${this.vectorSize}, Got: ${firstVectorSize}`);
          await this.recreateCollectionWithNewVectorSize(firstVectorSize);
        }
      }

      const response = await this.client.upsert(this.collectionName, {
        wait: true,
        points: points.map((point, index) => ({
          id: point.id || Date.now() + index,
          vector: point.vector,
          payload: {
            title: point.title,
            content: point.content,
            url: point.url,
            publishedAt: point.publishedAt,
            source: point.source,
            summary: point.summary,
            timestamp: new Date().toISOString()
          }
        }))
      });

      console.log(`Upserted ${points.length} points to Qdrant`);
      return response;
    } catch (error) {
      console.error('Error upserting points:', error);
      throw error;
    }
  }

  async search(queryVector, limit = 5, filter = null) {
    try {
      // Validate query vector dimension
      if (queryVector.length !== this.vectorSize) {
        throw new Error(`Query vector dimension ${queryVector.length} doesn't match collection dimension ${this.vectorSize}`);
      }

      const searchParams = {
        vector: queryVector,
        limit,
        with_payload: true,
        with_vector: false
      };

      if (filter) {
        searchParams.filter = filter;
      }

      const results = await this.client.search(this.collectionName, searchParams);
      
      return results.map(result => ({
        id: result.id,
        score: result.score,
        payload: result.payload
      }));
    } catch (error) {
      console.error('Error searching Qdrant:', error);
      throw error;
    }
  }

  async searchWithMetadata(queryVector, limit = 5, minScore = 0.7) {
    try {
      const results = await this.search(queryVector, limit * 2); // Get more results for filtering
      
      // Filter by minimum score and return top results
      const filteredResults = results
        .filter(result => result.score >= minScore)
        .slice(0, limit);

      return filteredResults.map(result => ({
        ...result.payload,
        relevanceScore: result.score,
        id: result.id
      }));
    } catch (error) {
      console.error('Error in searchWithMetadata:', error);
      throw error;
    }
  }

  async getCollectionInfo() {
    try {
      const info = await this.client.getCollection(this.collectionName);
      return {
        name: this.collectionName,
        vectorsCount: info.vectors_count,
        indexedVectorsCount: info.indexed_vectors_count,
        pointsCount: info.points_count,
        segmentsCount: info.segments_count,
        status: info.status,
        vectorSize: this.vectorSize
      };
    } catch (error) {
      console.error('Error getting collection info:', error);
      return { error: error.message };
    }
  }

  async deleteCollection() {
    try {
      await this.client.deleteCollection(this.collectionName);
      console.log(`Collection ${this.collectionName} deleted`);
    } catch (error) {
      console.error('Error deleting collection:', error);
      throw error;
    }
  }

  async deletePoints(pointIds) {
    try {
      await this.client.delete(this.collectionName, {
        wait: true,
        points: pointIds
      });
      console.log(`Deleted ${pointIds.length} points`);
    } catch (error) {
      console.error('Error deleting points:', error);
      throw error;
    }
  }

  // Health check
  async healthCheck() {
    try {
      const collections = await this.client.getCollections();
      const collectionInfo = await this.getCollectionInfo();
      
      return {
        status: 'healthy',
        collections: collections.collections.length,
        newsCollection: collectionInfo,
        vectorSize: this.vectorSize
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}

module.exports = new QdrantService();