const { GoogleGenerativeAI } = require('@google/generative-ai');

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.genAI = null;
    this.model = null;
  }

  async testConnection() {
    try {
      if (!this.apiKey) {
        throw new Error('GEMINI_API_KEY not configured');
      }

      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-pro' });

      // Test with a simple prompt
      const result = await this.model.generateContent('Hello, this is a test.');
      const response = await result.response;
      console.log('Gemini API connection successful');
    } catch (error) {
      console.error('Gemini API connection failed:', error.message);
      throw error;
    }
  }

  async generateResponse(prompt, context = [], options = {}) {
    try {
      if (!this.model) {
        await this.testConnection();
      }

      const systemPrompt = this.buildSystemPrompt();
      const contextPrompt = this.buildContextPrompt(context);
      const fullPrompt = `${systemPrompt}\n\n${contextPrompt}\n\nUser Question: ${prompt}\n\nResponse:`;

      const generationConfig = {
        temperature: options.temperature || 0.7,
        topK: options.topK || 40,
        topP: options.topP || 0.95,
        maxOutputTokens: options.maxTokens || 1000,
      };

      const result = await this.model.generateContent(fullPrompt, {
        generationConfig,
      });

      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Error generating response:', error);
      throw new Error(`Failed to generate response: ${error.message}`);
    }
  }

  async generateStreamingResponse(prompt, context = [], options = {}) {
    try {
      if (!this.model) {
        await this.testConnection();
      }

      const systemPrompt = this.buildSystemPrompt();
      const contextPrompt = this.buildContextPrompt(context);
      const fullPrompt = `${systemPrompt}\n\n${contextPrompt}\n\nUser Question: ${prompt}\n\nResponse:`;

      const generationConfig = {
        temperature: options.temperature || 0.7,
        topK: options.topK || 40,
        topP: options.topP || 0.95,
        maxOutputTokens: options.maxTokens || 1000,
      };

      const result = await this.model.generateContentStream(fullPrompt, {
        generationConfig,
      });

      return result.stream;
    } catch (error) {
      console.error('Error generating streaming response:', error);
      throw new Error(`Failed to generate streaming response: ${error.message}`);
    }
  }

  buildSystemPrompt() {
    return `You are a helpful AI assistant specializing in news analysis and information retrieval. 

Your role:
- Answer questions based on the provided news articles context
- Provide accurate, concise, and informative responses
- Cite specific articles when relevant
- If the context doesn't contain enough information, say so clearly
- Maintain a professional but conversational tone
- Focus on factual information from the news sources

Guidelines:
- Always base your answers on the provided context
- Be objective and balanced in your responses
- Include relevant dates, sources, or article titles when available
- If asked about recent events, mention the publication dates of articles
- Keep responses focused and avoid unnecessary elaboration`;
  }

  buildContextPrompt(context) {
    if (!context || context.length === 0) {
      return "No relevant news articles found for this query.";
    }

    let contextPrompt = "Relevant News Articles:\n\n";
    
    context.forEach((article, index) => {
      contextPrompt += `Article ${index + 1}:\n`;
      contextPrompt += `Title: ${article.title}\n`;
      contextPrompt += `Source: ${article.source || 'Unknown'}\n`;
      contextPrompt += `Published: ${article.publishedAt || 'Unknown date'}\n`;
      contextPrompt += `Content: ${article.content}\n`;
      if (article.url) {
        contextPrompt += `URL: ${article.url}\n`;
      }
      contextPrompt += `Relevance Score: ${article.relevanceScore?.toFixed(2) || 'N/A'}\n\n`;
    });

    return contextPrompt;
  }

  async summarizeNews(articles, options = {}) {
    try {
      const articlesText = articles.map(article => 
        `${article.title}: ${article.content.substring(0, 500)}...`
      ).join('\n\n');

      const prompt = `Please provide a concise summary of the following news articles. Focus on the main themes, key events, and important developments:

${articlesText}

Summary:`;

      return await this.generateResponse(prompt, [], options);
    } catch (error) {
      console.error('Error summarizing news:', error);
      throw error;
    }
  }

  async answerQuestion(question, context, chatHistory = []) {
    try {
      // Include chat history for context continuity
      let historyContext = '';
      if (chatHistory.length > 0) {
        historyContext = '\n\nRecent conversation context:\n';
        chatHistory.slice(-3).forEach(msg => {
          if (msg.type === 'user') {
            historyContext += `User: ${msg.content}\n`;
          } else if (msg.type === 'bot') {
            historyContext += `Assistant: ${msg.content}\n`;
          }
        });
      }

      const enhancedPrompt = `${question}${historyContext}`;
      
      return await this.generateResponse(enhancedPrompt, context, {
        temperature: 0.7,
        maxTokens: 800
      });
    } catch (error) {
      console.error('Error answering question:', error);
      throw error;
    }
  }

  // Health check
  async healthCheck() {
    try {
      await this.generateResponse('Health check test', [], { maxTokens: 10 });
      return { 
        status: 'healthy',
        model: 'gemini-pro',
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

module.exports = new GeminiService();
