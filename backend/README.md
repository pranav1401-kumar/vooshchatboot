# RAG News Chatbot Backend

A production-ready Node.js backend for a RAG-powered news chatbot that uses Retrieval-Augmented Generation to answer questions about current news.

## 🏗️ Architecture

### Tech Stack
- **Backend Framework**: Node.js + Express
- **Vector Database**: Qdrant
- **Embeddings**: Jina Embeddings API (jina-embeddings-v2-base-en)
- **LLM**: Google Gemini Pro
- **Caching & Sessions**: Redis
- **Real-time Communication**: Socket.io

### System Components

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   News Sources  │    │   Embedding     │    │   Vector DB     │
│   (RSS Feeds)   │───▶│   Service       │───▶│   (Qdrant)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
┌─────────────────┐    ┌─────────────────┐              │
│   Frontend      │    │   Express API   │              │
│   (React)       │◄──▶│   + Socket.io   │◄─────────────┘
└─────────────────┘    └─────────────────┘
                                │
                       ┌─────────────────┐    ┌─────────────────┐
                       │   Redis Cache   │    │   Gemini LLM    │
                       │   & Sessions    │    │   Service       │
                       └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Redis server
- Qdrant vector database
- API keys for Jina Embeddings and Google Gemini

### Installation

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd rag-news-chatbot-backend
npm install
```

2. **Environment Setup**
```bash
cp .env.example .env
# Edit .env with your API keys and configuration
```

3. **Required Environment Variables**
```env
# API Keys (Required)
GEMINI_API_KEY=your_gemini_api_key_here
JINA_API_KEY=your_jina_api_key_here

# Services (Optional - defaults provided)
REDIS_URL=redis://localhost:6379
QDRANT_URL=http://localhost:6333

# Configuration
PORT=5000
NODE_ENV=development
```

4. **Setup and Initialize**
```bash
# Initialize services and check configuration
npm run setup

# Ingest news articles (required for first run)
npm run ingest
```

5. **Start the Server**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## 📡 API Endpoints

### Chat Endpoints
- `POST /api/chat/message` - Send a message and get AI response
- `POST /api/chat/stream` - Stream AI response in real-time
- `GET /api/chat/history/:sessionId` - Get chat history
- `POST /api/chat/search` - Search news articles
- `GET /api/chat/health` - Service health check

### Session Management
- `POST /api/session/create` - Create new session
- `GET /api/session/:sessionId` - Get session info
- `DELETE /api/session/:sessionId/history` - Clear chat history
- `DELETE /api/session/:sessionId` - Delete session
- `PUT /api/session/:sessionId/activity` - Update session activity

### News Management
- `GET /api/news/stats` - Get news collection statistics
- `POST /api/news/ingest` - Trigger news ingestion
- `GET /api/news/health` - News service health check

## 🔄 Socket.io Events

### Client → Server
- `join_session` - Join a chat session
- `send_message` - Send a new message
- `clear_history` - Clear chat history
- `typing` - Send typing indicator
- `search_news` - Search for news articles

### Server → Client
- `session_joined` - Session joined successfully
- `new_message` - New message in chat
- `response_start` - AI response started
- `response_chunk` - Streaming response chunk
- `response_complete` - AI response completed
- `bot_typing` - Bot typing indicator
- `search_results` - Search results returned

## 🗄️ Data Flow

### News Ingestion Process
1. **RSS Feed Parsing**: Fetch articles from multiple news sources
2. **Content Extraction**: Clean and extract meaningful content
3. **Embedding Generation**: Create vector embeddings using Jina API
4. **Vector Storage**: Store in Qdrant with metadata

### Chat Query Process
1. **Query Processing**: Receive user question
2. **Cache Check**: Look for cached similar queries
3. **Embedding**: Generate query embedding
4. **Vector Search**: Find relevant articles in Qdrant
5. **Context Building**: Prepare context for LLM
6. **Response Generation**: Generate answer using Gemini
7. **Caching**: Cache results and store in session history

## 🔧 Configuration

### Caching Strategy
- **Search Results**: 5-minute TTL for similar queries
- **Session Data**: 1-hour TTL for inactive sessions
- **Chat History**: 50 messages max per session

### Performance Optimizations
- Connection pooling for Redis
- Batch embedding generation
- Response streaming for real-time UX
- Vector search result caching

### Rate Limiting
- 100 requests per 15 minutes per IP
- Configurable via environment variables

## 📊 Monitoring & Health Checks

### Health Check Endpoints
```bash
# Overall system health
GET /health

# Individual service health
GET /api/chat/health
GET /api/news/health
```

### Service Status Monitoring
- Redis connection status
- Qdrant collection statistics
- API service availability
- Error rate tracking

## 🛠️ Development

### Running Tests
```bash
# Unit tests
npm test

# Integration tests
npm run test:integration
```

### Database Operations
```bash
# Clear all data
npm run db:clear

# Backup vector database
npm run db:backup

# Re-ingest news articles
npm run ingest 100  # ingest up to 100 articles
```

### Debugging
```bash
# Enable debug mode
DEBUG=* npm run dev

# View Redis data
npm run redis:cli

# Monitor Qdrant
npm run qdrant:status
```

## 🚀 Deployment

### Environment Configuration
```env
NODE_ENV=production
PORT=5000

# Production Redis (e.g., Redis Cloud)
REDIS_URL=redis://username:password@host:port

# Production Qdrant (e.g., Qdrant Cloud)
QDRANT_URL=https://your-cluster.qdrant.io
QDRANT_API_KEY=your_api_key

# Frontend URL for CORS
FRONTEND_URL=https://your-frontend-domain.com
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

### Hosting Recommendations
- **Backend**: Render, Railway, Digital Ocean App Platform
- **Redis**: Redis Cloud, Upstash
- **Qdrant**: Qdrant Cloud, self-hosted
- **Monitoring**: Sentry, LogRocket

## 🔒 Security

### API Security
- Rate limiting per IP
- Input validation and sanitization
- Helmet.js security headers
- CORS configuration

### Data Protection
- Session-based isolation
- TTL-based data expiration
- API key encryption
- Environment variable security

## 📈 Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Session store sharing via Redis
- Vector database clustering

### Performance Optimization
- CDN for static assets
- Database connection pooling
- Async processing for heavy operations
- Caching layers

## 🐛 Troubleshooting

### Common Issues

**Service Connection Failures**
```bash
# Check Redis connection
redis-cli ping

# Check Qdrant status
curl http://localhost:6333/collections

# Verify API keys
npm run setup
```

**Embedding Generation Errors**
- Verify Jina API key validity
- Check text length limits (8000 chars)
- Monitor API rate limits

**Vector Search Issues**
- Ensure collection exists and has data
- Check embedding dimensions match
- Verify minimum score thresholds

### Logging
```bash
# View application logs
npm run logs

# Monitor error patterns
npm run logs:error

# Performance monitoring
npm run logs:perf
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Related Projects

- [Frontend Repository](../frontend) - React frontend for the chatbot
- [Deployment Scripts](../deployment) - Docker and deployment configurations

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting guide
- Review the API documentation