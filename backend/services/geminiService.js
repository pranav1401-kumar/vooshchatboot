const axios = require('axios');

class LLMService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY; // Fallback to any API key
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.model = 'moonshotai/kimi-k2-instruct-0905'; // Free Groq model
    this.maxRetries = 3;
    this.requestDelay = 1000;
  }

  async testConnection() {
    try {
      if (!this.apiKey) {
        throw new Error('API key not configured. Please set GROQ_API_KEY or get a free key from https://console.groq.com/');
      }

      // Test with a simple request
      await this.generateResponse('Hi', []);
      console.log('Groq API connection successful');
    } catch (error) {
      console.error('Groq API connection failed:', error.message);
      throw error;
    }
  }

  async generateResponse(prompt, context = [], options = {}) {
    try {
      const systemPrompt = this.buildSystemPrompt();
      const contextPrompt = this.buildContextPrompt(context);
      
      const messages = [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user", 
          content: `${contextPrompt}\n\nUser Question: ${prompt}`
        }
      ];

      const response = await axios.post(
        this.baseUrl,
        {
          model: this.model,
          messages: messages,
          temperature: options.temperature || 0.7,
          max_tokens: options.maxTokens || 500,
          stream: false
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data && response.data.choices && response.data.choices[0]) {
        return response.data.choices[0].message.content;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error generating response:', error.message);
      
      if (error.response) {
        console.error('API Error:', error.response.data);
        throw new Error(`API Error: ${error.response.data.error?.message || error.response.statusText}`);
      }
      
      throw new Error(`Failed to generate response: ${error.message}`);
    }
  }

  async generateStreamingResponse(prompt, context = [], options = {}) {
    try {
      const systemPrompt = this.buildSystemPrompt();
      const contextPrompt = this.buildContextPrompt(context);
      
      const messages = [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user", 
          content: `${contextPrompt}\n\nUser Question: ${prompt}`
        }
      ];

      // For streaming, we'll simulate it by breaking the response into chunks
      const fullResponse = await this.generateResponse(prompt, context, options);
      
      // Create a fake stream generator
      const createStream = function* () {
        const words = fullResponse.split(' ');
        for (let i = 0; i < words.length; i += 3) {
          const chunk = words.slice(i, i + 3).join(' ') + ' ';
          yield { text: () => chunk };
        }
      };

      return createStream();
    } catch (error) {
      console.error('Error generating streaming response:', error);
      throw error;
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

module.exports = new LLMService();