require('dotenv').config();
const axios = require('axios');
const Parser = require('rss-parser');
const cheerio = require('cheerio');
const { qdrantService, embeddingService } = require('../services');

class NewsIngestion {
  constructor() {
    this.parser = new Parser({
      customFields: {
        item: ['description', 'content:encoded', 'contentSnippet']
      }
    });
    // Updated with working RSS feeds
    this.sources = this.getRSSFeeds();
  }

  getRSSFeeds() {
    const workingFeeds = [
      'https://feeds.bbci.co.uk/news/rss.xml',
      'https://feeds.nbcnews.com/nbcnews/public/world',
      'https://feeds.washingtonpost.com/rss/world',
      'https://www.theguardian.com/world/rss',
      'https://feeds.npr.org/1001/rss.xml',
      'https://feeds.abcnews.go.com/abcnews/topstories',
      'https://feeds.skynews.com/feeds/rss/world.xml'
    ];

    const envFeeds = process.env.RSS_FEEDS;
    if (envFeeds) {
      return envFeeds.split(',').map(feed => feed.trim());
    }

    return workingFeeds;
  }

  async fetchArticleContent(url) {
    try {
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Remove unwanted elements
      $('script, style, nav, footer, aside, .advertisement, .ad, .social-share').remove();
      
      // Try different selectors for article content
      const contentSelectors = [
        'article',
        '.article-content',
        '.story-body',
        '.entry-content',
        '.post-content',
        '.content',
        '[data-module="ArticleBody"]',
        '.story-text',
        '.article-body',
        '.post-body'
      ];

      let content = '';
      for (const selector of contentSelectors) {
        const element = $(selector);
        if (element.length > 0) {
          content = element.text().trim();
          break;
        }
      }

      // Fallback to paragraphs if no specific content found
      if (!content) {
        content = $('p').map((i, el) => $(el).text()).get().join(' ');
      }

      // Clean up the content
      content = content
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, ' ')
        .trim();

      return content.substring(0, 2000); // Limit content length
    } catch (error) {
      console.warn(`Failed to fetch article content from ${url}:`, error.message);
      return null;
    }
  }

  async processFeed(feedUrl) {
    try {
      console.log(`Processing feed: ${feedUrl}`);
      
      const feed = await this.parser.parseURL(feedUrl);
      const articles = [];

      for (const item of feed.items.slice(0, 8)) { // Limit to 8 articles per feed
        try {
          // Extract content from description
          let content = item.contentSnippet || item.description || item.summary || '';
          
          // Clean HTML from description
          if (content) {
            content = content.replace(/<[^>]*>/g, '').trim();
          }
          
          // If content is too short, try to fetch from URL
          if (content.length < 150 && item.link) {
            const fetchedContent = await this.fetchArticleContent(item.link);
            if (fetchedContent && fetchedContent.length > content.length) {
              content = fetchedContent;
            }
          }

          // Skip if still no meaningful content
          if (content.length < 50) {
            console.warn(`Skipping article with insufficient content: ${item.title}`);
            continue;
          }

          const article = {
            title: item.title || 'No title',
            content: content,
            url: item.link,
            publishedAt: item.pubDate || item.isoDate || new Date().toISOString(),
            source: feed.title || this.extractDomainFromUrl(feedUrl),
            summary: content.substring(0, 200) + '...',
            feedUrl: feedUrl
          };

          articles.push(article);
        } catch (error) {
          console.error(`Error processing article "${item.title}":`, error.message);
        }
      }

      console.log(`Collected ${articles.length} articles from ${feedUrl}`);
      return articles;
    } catch (error) {
      console.error(`Error processing feed ${feedUrl}:`, error.message);
      // Try alternative approach for problematic feeds
      if (error.message.includes('ENOTFOUND') || error.message.includes('network')) {
        console.log('Network error - skipping this feed');
      }
      return [];
    }
  }

  extractDomainFromUrl(url) {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return 'Unknown';
    }
  }

  async generateEmbeddingsForArticles(articles) {
    console.log(`Generating embeddings for ${articles.length} articles...`);
    
    const articlesWithEmbeddings = [];
    
    // Process articles individually to handle errors better
    for (let i = 0; i < articles.length; i++) {
      try {
        console.log(`Processing article ${i + 1}/${articles.length}: ${articles[i].title.substring(0, 50)}...`);
        
        const text = `${articles[i].title}\n\n${articles[i].content}`;
        const embedding = await embeddingService.generateEmbedding(text);
        
        articlesWithEmbeddings.push({
          ...articles[i],
          vector: embedding
        });
        
        // Add delay to respect rate limits
        if (i < articles.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
      } catch (error) {
        console.error(`Error generating embedding for article "${articles[i].title}":`, error.message);
        // Continue with other articles
      }
    }

    console.log(`Successfully generated ${articlesWithEmbeddings.length} embeddings`);
    return articlesWithEmbeddings;
  }

  async storeInVectorDB(articlesWithEmbeddings) {
    console.log(`Storing ${articlesWithEmbeddings.length} articles in vector database...`);
    
    const points = articlesWithEmbeddings.map((article, index) => ({
      id: Date.now() + index,
      vector: article.vector,
      title: article.title,
      content: article.content,
      url: article.url,
      publishedAt: article.publishedAt,
      source: article.source,
      summary: article.summary
    }));

    await qdrantService.upsertPoints(points);
    console.log(`Successfully stored ${points.length} articles`);
  }

  async run(maxArticles = 30) {
    try {
      console.log('Starting news ingestion process...');
      console.log(`Processing ${this.sources.length} RSS feeds`);

      // Initialize services
      await qdrantService.initialize();
      await embeddingService.testConnection();

      let allArticles = [];

      // Process each RSS feed
      for (const feedUrl of this.sources) {
        try {
          const articles = await this.processFeed(feedUrl);
          allArticles.push(...articles);
          
          // Add delay between feeds to be respectful
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`Failed to process feed ${feedUrl}:`, error.message);
          continue; // Continue with other feeds
        }
      }

      console.log(`Total articles collected: ${allArticles.length}`);

      if (allArticles.length === 0) {
        console.log('No articles collected. This might be due to network issues.');
        console.log('Try running the ingestion again or check your internet connection.');
        return;
      }

      // Limit total articles if needed
      if (allArticles.length > maxArticles) {
        allArticles = allArticles.slice(0, maxArticles);
        console.log(`Limited to ${maxArticles} articles`);
      }

      // Generate embeddings
      const articlesWithEmbeddings = await this.generateEmbeddingsForArticles(allArticles);

      if (articlesWithEmbeddings.length === 0) {
        console.log('No embeddings generated. Please check your embedding service configuration.');
        return;
      }

      // Store in vector database
      await this.storeInVectorDB(articlesWithEmbeddings);

      // Print summary
      const collectionInfo = await qdrantService.getCollectionInfo();
      console.log('\nIngestion Summary:');
      console.log(`Articles processed: ${allArticles.length}`);
      console.log(`Articles with embeddings: ${articlesWithEmbeddings.length}`);
      console.log(`Total articles in database: ${collectionInfo.pointsCount || 'Unknown'}`);
      console.log('News ingestion completed successfully!');

    } catch (error) {
      console.error('News ingestion failed:', error);
      throw error;
    }
  }
}

// Main execution
async function main() {
  const maxArticles = process.argv[2] ? parseInt(process.argv[2]) : 30;
  
  console.log(`Starting news ingestion with max ${maxArticles} articles...`);
  
  const ingestion = new NewsIngestion();
  
  try {
    await ingestion.run(maxArticles);
    process.exit(0);
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = NewsIngestion;