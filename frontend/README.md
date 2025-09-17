# RAG News Chatbot Frontend

A modern React frontend for the RAG-powered news chatbot with real-time chat, streaming responses, and a beautiful dark/light theme interface.

## 🚀 Features

- **Real-time Chat**: Socket.io powered real-time messaging
- **Streaming Responses**: Live streaming AI responses with typing indicators
- **Source Attribution**: View news sources and relevance scores for each response
- **Session Management**: Persistent chat sessions with history
- **Dark/Light Theme**: Automatic theme detection with manual toggle
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Modern UI**: Clean, professional interface with smooth animations
- **Markdown Support**: Full markdown rendering with syntax highlighting
- **Copy to Clipboard**: Easy copying of messages and code blocks

## 🏗️ Tech Stack

- **Framework**: React 18 with Hooks
- **Styling**: SCSS with CSS custom properties
- **Real-time**: Socket.io Client
- **HTTP Client**: Axios
- **Markdown**: React Markdown with syntax highlighting
- **Icons**: Lucide React
- **Notifications**: React Hot Toast
- **UUID**: For session management

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Backend server running on `http://localhost:5000`

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Environment Setup**
```bash
cp .env.example .env
# Edit .env with your backend URL if different from default
```

3. **Start Development Server**
```bash
npm start
```

The app will open at `http://localhost:3000`

## 🔧 Configuration

### Environment Variables
```env
# Backend Configuration
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000

# App Settings
REACT_APP_NAME=RAG News Chatbot
REACT_APP_ENABLE_STREAMING=true
REACT_APP_MAX_MESSAGE_LENGTH=1000
REACT_APP_MAX_HISTORY_MESSAGES=100
```

### Build Configuration
```json
{
  "proxy": "http://localhost:5000",
  "homepage": "."
}
```

## 📱 UI Components

### Main Components
- **App**: Root component with theme and session management
- **ChatInterface**: Main chat interface with input and message display
- **MessageList**: Scrollable message list with date grouping
- **Message**: Individual message component with markdown support
- **StreamingMessage**: Real-time streaming message display
- **Header**: Top navigation with theme toggle and session controls
- **Sidebar**: Collapsible sidebar with chat history and statistics
- **WelcomeScreen**: Initial landing screen with sample questions

### Context Providers
- **SocketContext**: WebSocket connection management
- **ChatContext**: Chat state management and message handling

## 🎨 Styling Architecture

### SCSS Structure
```
src/styles/
├── App.scss          # Global styles and CSS variables
├── components/       # Component-specific styles
│   ├── ChatInterface.scss
│   ├── Message.scss
│   ├── Header.scss
│   └── Sidebar.scss
```

### Theme System
- CSS custom properties for consistent theming
- Automatic dark/light mode detection
- Manual theme toggle with localStorage persistence
- Smooth transitions between themes

### Design Tokens
```scss
:root {
  --color-primary: #2563eb;
  --color-background: #ffffff;
  --color-text-primary: #1e293b;
  --spacing-md: 16px;
  --radius-md: 8px;
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}
```

## 🔌 Real-time Features

### Socket.io Integration
- Automatic connection management
- Reconnection handling
- Connection status indicators
- Error handling and user feedback

### Event Handling
```javascript
// Outgoing events
socket.emit('join_session', { sessionId });
socket.emit('send_message', { message, sessionId });
socket.emit('clear_history', { sessionId });

// Incoming events
socket.on('session_joined', handleSessionJoined);
socket.on('response_chunk', handleResponseChunk);
socket.on('response_complete', handleResponseComplete);
```

## 💾 State Management

### Chat Context
```javascript
const {
  messages,
  isTyping,
  isBotTyping,
  loading,
  streamingMessage,
  sendMessage,
  clearHistory,
  setTyping
} = useChat();
```

### Session Management
- Automatic session ID generation
- LocalStorage persistence
- Session validation
- New session creation

## 📱 Responsive Design

### Breakpoints
- **Desktop**: 1024px+
- **Tablet**: 768px - 1023px
- **Mobile**: 320px - 767px

### Mobile Optimizations
- Touch-friendly interface
- Optimized sidebar for mobile
- Responsive typography
- Optimized spacing and sizing

## ⚡ Performance

### Optimizations
- Component memoization with React.memo
- Efficient re-rendering with proper dependencies
- Lazy loading of non-critical components
- Optimized bundle size
- Image optimization

### Bundle Analysis
```bash
npm run build
npm install -g serve
serve -s build
```

## 🎯 User Experience

### Accessibility
- Semantic HTML structure
- ARIA labels and roles
- Keyboard navigation support
- Focus management
- Screen reader compatibility

### Loading States
- Connection status indicators
- Typing indicators
- Loading spinners
- Error states with retry options

### Animations
- Smooth page transitions
- Message animations
- Hover effects
- Loading animations

## 🧪 Development

### Available Scripts
```bash
npm start          # Development server
npm run build      # Production build
npm test           # Run tests
npm run lint       # ESLint
npm run lint:fix   # Fix ESLint issues
```

### Code Quality
- ESLint configuration
- Prettier formatting
- PropTypes validation
- Component documentation

### Development Tools
- React Developer Tools
- Redux DevTools (if using Redux)
- Browser debugging
- Hot reloading

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Environment-specific Builds
```bash
# Production
REACT_APP_NODE_ENV=production npm run build

# Staging
REACT_APP_API_URL=https://staging-api.example.com npm run build
```

### Hosting Options
- **Netlify**: Automatic deployments from Git
- **Vercel**: Zero-config deployments
- **AWS S3 + CloudFront**: Scalable static hosting
- **GitHub Pages**: Free hosting for public repos

### Deployment Configuration
```bash
# Build and deploy to Netlify
npm run build
npx netlify deploy --prod --dir=build

# Deploy to Vercel
npx vercel --prod
```

## 🔒 Security

### Best Practices
- Environment variable validation
- XSS protection with DOMPurify
- Content Security Policy headers
- HTTPS enforcement
- Input sanitization

### API Security
- Request validation
- Error message sanitization
- Rate limiting awareness
- Secure token handling

## 🐛 Troubleshooting

### Common Issues

**Socket Connection Fails**
```javascript
// Check network tab for WebSocket errors
// Verify backend is running
// Check CORS configuration
```

**Theme Not Persisting**
```javascript
// Clear localStorage
localStorage.removeItem('theme');
// Check if browser supports localStorage
```

**Messages Not Displaying**
```javascript
// Check console for errors
// Verify socket events are being received
// Check message format from backend
```

### Debug Mode
```bash
# Enable debug logging
REACT_APP_DEBUG=true npm start
```

## 📊 Analytics

### Performance Monitoring
- Core Web Vitals tracking
- Error boundary implementation
- Performance metrics collection
- User interaction tracking

### Usage Analytics
```javascript
// Track user interactions
const trackEvent = (event, properties) => {
  // Analytics implementation
};
```

## 🔄 Updates & Maintenance

### Dependency Management
```bash
# Check for outdated packages
npm outdated

# Update dependencies
npm update

# Security audit
npm audit
npm audit fix
```

### Version Management
- Semantic versioning
- Changelog maintenance
- Release notes
- Migration guides

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Code Style
- Follow React best practices
- Use functional components with hooks
- Implement proper error handling
- Write descriptive commit messages

## 📚 Resources

### Documentation
- [React Documentation](https://reactjs.org/docs)
- [Socket.io Client Documentation](https://socket.io/docs/v4/client-api/)
- [SCSS Documentation](https://sass-lang.com/documentation)

### Design System
- Color palette and typography guidelines
- Component library documentation
- Design tokens and variables
- Accessibility guidelines

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Related Projects

- [Backend Repository](../backend) - Node.js backend with RAG pipeline
- [Deployment Scripts](../deployment) - Docker and deployment configurations
- [Documentation](../docs) - Complete project documentation