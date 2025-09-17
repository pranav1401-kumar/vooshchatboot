import React from 'react';
import { Newspaper, MessageCircle, Search, Zap } from 'lucide-react';
import './WelcomeScreen.scss';

const WelcomeScreen = ({ onSampleClick }) => {
  const sampleQuestions = [
    "What are the latest developments in artificial intelligence?",
    "Tell me about recent climate change news",
    "What's happening in the stock market today?",
    "Any updates on international politics?",
    "What are the trending technology stories?",
    "Recent developments in healthcare and medicine"
  ];

  const features = [
    {
      icon: <Search size={24} />,
      title: "Real-time News Search",
      description: "Ask questions about current events and get answers based on the latest news articles"
    },
    {
      icon: <Zap size={24} />,
      title: "AI-Powered Responses",
      description: "Get intelligent, contextual answers powered by advanced AI technology"
    },
    {
      icon: <MessageCircle size={24} />,
      title: "Natural Conversation",
      description: "Chat naturally with our AI assistant about news and current events"
    },
    {
      icon: <Newspaper size={24} />,
      title: "Multiple Sources",
      description: "Answers are based on articles from trusted news sources worldwide"
    }
  ];

  return (
    <div className="welcome-screen">
      <div className="welcome-header">
        <div className="welcome-icon">
          <Newspaper size={48} />
        </div>
        <h1 className="welcome-title">RAG News Chatbot</h1>
        <p className="welcome-subtitle">
          Ask me anything about current news and events. I'll search through the latest articles to give you informed, up-to-date answers.
        </p>
      </div>

      <div className="features-grid">
        {features.map((feature, index) => (
          <div key={index} className="feature-card">
            <div className="feature-icon">
              {feature.icon}
            </div>
            <h3 className="feature-title">{feature.title}</h3>
            <p className="feature-description">{feature.description}</p>
          </div>
        ))}
      </div>

      <div className="sample-questions">
        <h3 className="sample-title">Try asking about:</h3>
        <div className="sample-grid">
          {sampleQuestions.map((question, index) => (
            <button
              key={index}
              className="sample-question"
              onClick={() => onSampleClick(question)}
            >
              <MessageCircle size={16} />
              {question}
            </button>
          ))}
        </div>
      </div>

      <div className="welcome-footer">
        <p className="disclaimer">
          This chatbot provides information based on recent news articles. 
          Always verify important information from official sources.
        </p>
      </div>
    </div>
  );
};

export default WelcomeScreen;