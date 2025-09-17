const redis = require('redis');

class RedisService {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.client = redis.createClient({
        url: redisUrl,
        password: process.env.REDIS_PASSWORD || undefined,
        retry_strategy: (options) => {
          if (options.error && options.error.code === 'ECONNREFUSED') {
            console.error('Redis connection refused');
            return new Error('Redis connection refused');
          }
          if (options.times_connected > 10) {
            return new Error('Redis retry attempts exhausted');
          }
          return Math.min(options.attempt * 100, 3000);
        }
      });

      this.client.on('error', (err) => {
        console.error('Redis error:', err);
        this.isConnected = false;
      });

      this.client.on('connect', () => {
        console.log('Redis connected');
        this.isConnected = true;
      });

      this.client.on('disconnect', () => {
        console.log('Redis disconnected');
        this.isConnected = false;
      });

      await this.client.connect();
    } catch (error) {
      console.error('Redis connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.disconnect();
      this.isConnected = false;
    }
  }

  // Helper function to create consistent timestamps
  createTimestamp() {
    return new Date().toISOString();
  }

  // Session management
  async createSession(sessionId) {
    const sessionKey = `session:${sessionId}`;
    const sessionData = {
      id: sessionId,
      createdAt: this.createTimestamp(),
      lastActivity: this.createTimestamp(),
      messageCount: 0
    };
    
    await this.client.hSet(sessionKey, sessionData);
    await this.client.expire(sessionKey, parseInt(process.env.REDIS_TTL) || 3600);
    
    return sessionData;
  }

  async getSession(sessionId) {
    const sessionKey = `session:${sessionId}`;
    const sessionData = await this.client.hGetAll(sessionKey);
    
    if (Object.keys(sessionData).length === 0) {
      return null;
    }
    
    return sessionData;
  }

  async updateSession(sessionId, data) {
    const sessionKey = `session:${sessionId}`;
    await this.client.hSet(sessionKey, {
      ...data,
      lastActivity: this.createTimestamp()
    });
    await this.client.expire(sessionKey, parseInt(process.env.REDIS_TTL) || 3600);
  }

  // Chat history management with fixed timestamps
  async addMessage(sessionId, message) {
    const historyKey = `history:${sessionId}`;
    const messageData = {
      id: message.id || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: this.createTimestamp(),
      ...message
    };

    await this.client.lPush(historyKey, JSON.stringify(messageData));
    await this.client.lTrim(historyKey, 0, parseInt(process.env.MAX_HISTORY_MESSAGES) || 50);
    await this.client.expire(historyKey, parseInt(process.env.REDIS_TTL) || 3600);

    // Update session message count
    await this.updateSession(sessionId, {
      messageCount: await this.client.lLen(historyKey)
    });

    return messageData;
  }

  async getChatHistory(sessionId, limit = 50) {
    const historyKey = `history:${sessionId}`;
    const messages = await this.client.lRange(historyKey, 0, limit - 1);
    
    return messages.map(msg => {
      try {
        const parsed = JSON.parse(msg);
        
        // Ensure timestamp is valid
        if (!parsed.timestamp || isNaN(new Date(parsed.timestamp).getTime())) {
          parsed.timestamp = this.createTimestamp();
        }
        
        return parsed;
      } catch (error) {
        console.error('Error parsing message:', error);
        return {
          id: Date.now().toString(),
          content: 'Error loading message',
          type: 'error',
          timestamp: this.createTimestamp()
        };
      }
    }).reverse();
  }

  async clearChatHistory(sessionId) {
    const historyKey = `history:${sessionId}`;
    const sessionKey = `session:${sessionId}`;
    
    await this.client.del(historyKey);
    await this.updateSession(sessionId, { messageCount: 0 });
    
    return true;
  }

  // Caching for search results
  async cacheSearchResult(query, result, ttl = 300) {
    const cacheKey = `search:${Buffer.from(query).toString('base64')}`;
    const cacheData = {
      ...result,
      cachedAt: this.createTimestamp()
    };
    await this.client.setEx(cacheKey, ttl, JSON.stringify(cacheData));
  }

  async getCachedSearchResult(query) {
    const cacheKey = `search:${Buffer.from(query).toString('base64')}`;
    const cached = await this.client.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  }

  // General caching
  async set(key, value, ttl = null) {
    const data = {
      value,
      timestamp: this.createTimestamp()
    };
    
    if (ttl) {
      await this.client.setEx(key, ttl, JSON.stringify(data));
    } else {
      await this.client.set(key, JSON.stringify(data));
    }
  }

  async get(key) {
    const cached = await this.client.get(key);
    if (!cached) return null;
    
    try {
      const data = JSON.parse(cached);
      return data.value;
    } catch (error) {
      console.error('Error parsing cached data:', error);
      return null;
    }
  }

  async del(key) {
    return await this.client.del(key);
  }

  async exists(key) {
    return await this.client.exists(key);
  }

  // Health check
  async healthCheck() {
    try {
      await this.client.ping();
      return { 
        status: 'healthy', 
        connected: this.isConnected,
        timestamp: this.createTimestamp()
      };
    } catch (error) {
      return { 
        status: 'unhealthy', 
        error: error.message,
        timestamp: this.createTimestamp()
      };
    }
  }
}

module.exports = new RedisService();