/**
 * Feishu Inbox - Enhanced Content Script
 * Intelligent content extraction with performance optimization
 * @author The Obsessive Designer
 */

// Prevent duplicate declarations if script is injected multiple times
if (typeof window.FeishuInboxExtractor === 'undefined') {

// Enhanced content extractor with better performance and UX
class EnhancedWebpageExtractor {
  constructor() {
    this.htmlToMarkdown = new EnhancedHtmlToMarkdown();
    this.cache = new Map();
    this.performanceMetrics = {};
    this.extractionQuality = 'unknown';
    
    this.init();
  }

  init() {
    this.startPerformanceTracking();
    this.setupVisibilityChangeHandler();
    this.setupMutationObserver();
  }

  startPerformanceTracking() {
    this.performanceMetrics.startTime = performance.now();
    this.performanceMetrics.domContentLoaded = document.readyState !== 'loading';
  }

  setupVisibilityChangeHandler() {
    // Re-extract if page becomes visible (tab switching)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.invalidateCache();
      }
    });
  }

  setupMutationObserver() {
    // Watch for dynamic content changes
    this.mutationObserver = new MutationObserver((mutations) => {
      const hasSignificantChanges = mutations.some(mutation => 
        mutation.type === 'childList' && 
        mutation.addedNodes.length > 0 &&
        Array.from(mutation.addedNodes).some(node => 
          node.nodeType === Node.ELEMENT_NODE &&
          (node.tagName === 'ARTICLE' || 
           node.tagName === 'MAIN' ||
           node.classList.contains('content'))
        )
      );
      
      if (hasSignificantChanges) {
        this.invalidateCache();
        this.notifyContentChanged();
      }
    });
    
    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false
    });
  }

  invalidateCache() {
    this.cache.clear();
    this.extractionQuality = 'unknown';
  }

  notifyContentChanged() {
    // Notify background script that content has changed
    chrome.runtime.sendMessage({
      action: 'contentChanged',
      url: window.location.href
    }).catch(() => {
      // Ignore errors if popup is not open
    });
  }

  // Enhanced title extraction with fallback chain
  getTitle() {
    const cacheKey = 'title';
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const extractors = [
      // JSON-LD structured data
      () => {
        const jsonLd = document.querySelector('script[type="application/ld+json"]');
        if (jsonLd) {
          try {
            const data = JSON.parse(jsonLd.textContent);
            return data.headline || data.name || data.title;
          } catch (e) {}
        }
      },
      
      // Open Graph
      () => document.querySelector('meta[property="og:title"]')?.content,
      
      // Twitter Card
      () => document.querySelector('meta[name="twitter:title"]')?.content,
      
      // Article title
      () => document.querySelector('article h1, .article-title, .post-title')?.textContent?.trim(),
      
      // Page title
      () => document.title,
      
      // First H1
      () => document.querySelector('h1')?.textContent?.trim(),
      
      // Fallback
      () => 'Untitled Page'
    ];

    let title;
    for (const extractor of extractors) {
      title = extractor();
      if (title && title.length > 0) {
        // Clean up title
        title = this.cleanText(title);
        if (title.length > 3) break;
      }
    }

    this.cache.set(cacheKey, title);
    return title;
  }

  // Enhanced description extraction
  getDescription() {
    const cacheKey = 'description';
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const extractors = [
      // JSON-LD structured data
      () => {
        const jsonLd = document.querySelector('script[type="application/ld+json"]');
        if (jsonLd) {
          try {
            const data = JSON.parse(jsonLd.textContent);
            return data.description;
          } catch (e) {}
        }
      },
      
      // Open Graph
      () => document.querySelector('meta[property="og:description"]')?.content,
      
      // Twitter Card
      () => document.querySelector('meta[name="twitter:description"]')?.content,
      
      // Meta description
      () => document.querySelector('meta[name="description"]')?.content,
      
      // Article excerpt
      () => document.querySelector('.excerpt, .summary, .lead')?.textContent?.trim(),
      
      // First paragraph in main content
      () => {
        const mainContent = this.getMainContentElement();
        const firstP = mainContent?.querySelector('p');
        return firstP?.textContent?.trim();
      },
      
      // Fallback to first paragraph
      () => document.querySelector('p')?.textContent?.trim()
    ];

    let description;
    for (const extractor of extractors) {
      description = extractor();
      if (description && description.length > 10) {
        description = this.cleanText(description);
        if (description.length > 50) {
          // Truncate if too long
          if (description.length > 300) {
            description = description.substring(0, 297) + '...';
          }
          break;
        }
      }
    }

    this.cache.set(cacheKey, description || '');
    return description || '';
  }

  // Smart main content detection
  getMainContentElement() {
    const cacheKey = 'mainContent';
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // Content selectors in order of preference
    const contentSelectors = [
      'main[role="main"]',
      'main',
      '[role="main"]',
      'article',
      '.main-content',
      '.content-main',
      '.post-content',
      '.entry-content',
      '.article-content',
      '.content',
      '#main-content',
      '#content',
      '#main'
    ];

    let mainContent = null;
    
    // Try semantic selectors first
    for (const selector of contentSelectors) {
      const element = document.querySelector(selector);
      if (element && this.isValidContentElement(element)) {
        mainContent = element;
        break;
      }
    }

    // Fallback: analyze page structure
    if (!mainContent) {
      mainContent = this.detectContentByAnalysis();
    }

    // Last resort: use body but clean it
    if (!mainContent) {
      mainContent = document.body.cloneNode(true);
      this.cleanContentElement(mainContent);
    }

    this.cache.set(cacheKey, mainContent);
    return mainContent;
  }

  isValidContentElement(element) {
    const textContent = element.textContent?.trim() || '';
    const wordCount = textContent.split(/\s+/).length;
    
    return (
      wordCount > 50 && // Must have substantial content
      textContent.length > 200 && // Must have reasonable character count
      !element.matches('nav, header, footer, aside, .nav, .navigation, .menu') // Not navigation
    );
  }

  detectContentByAnalysis() {
    // Score elements based on content density and semantic meaning
    const candidates = Array.from(document.querySelectorAll('div, section, article'));
    let bestCandidate = null;
    let bestScore = 0;

    candidates.forEach(element => {
      const score = this.calculateContentScore(element);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = element;
      }
    });

    return bestCandidate;
  }

  calculateContentScore(element) {
    if (!element || element.offsetHeight === 0) return 0;

    let score = 0;
    const text = element.textContent?.trim() || '';
    const wordCount = text.split(/\s+/).length;
    
    // Basic content metrics
    score += Math.min(wordCount / 100, 10); // Word count bonus (max 10 points)
    score += Math.min(text.length / 1000, 5); // Character count bonus (max 5 points)
    
    // Semantic bonuses
    if (element.tagName === 'ARTICLE') score += 15;
    if (element.tagName === 'MAIN') score += 10;
    if (element.classList.contains('content')) score += 8;
    if (element.classList.contains('post')) score += 8;
    if (element.classList.contains('article')) score += 8;
    
    // Structure bonuses
    const headings = element.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
    score += Math.min(headings * 2, 8); // Heading bonus
    
    const paragraphs = element.querySelectorAll('p').length;
    score += Math.min(paragraphs, 10); // Paragraph bonus
    
    // Penalties
    if (element.matches('nav, header, footer, aside')) score -= 20;
    if (element.classList.contains('sidebar')) score -= 15;
    if (element.classList.contains('navigation')) score -= 15;
    if (element.classList.contains('menu')) score -= 10;
    if (element.classList.contains('ads')) score -= 20;
    if (element.classList.contains('comments')) score -= 5;
    
    return Math.max(score, 0);
  }

  cleanContentElement(element) {
    // Remove unwanted elements
    const unwantedSelectors = [
      'script', 'style', 'noscript', 'iframe', 'embed', 'object',
      'nav', 'header', 'footer', 'aside',
      '.nav', '.navigation', '.menu', '.sidebar',
      '.ads', '.advertisement', '.promotion',
      '.related-posts', '.comments', '.social-share',
      '[style*="display: none"]', '[style*="visibility: hidden"]'
    ];

    unwantedSelectors.forEach(selector => {
      const elements = element.querySelectorAll(selector);
      elements.forEach(el => el.remove());
    });

    // Remove empty elements
    const emptyElements = element.querySelectorAll('*:empty:not(img, br, hr, input, textarea, select)');
    emptyElements.forEach(el => {
      if (!el.textContent?.trim() && !el.querySelector('img')) {
        el.remove();
      }
    });
  }

  // Enhanced content extraction with quality assessment
  getContentAsMarkdown() {
    const cacheKey = 'markdown';
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const startTime = performance.now();
    const mainContent = this.getMainContentElement();
    
    if (!mainContent) {
      this.extractionQuality = 'poor';
      return 'Content extraction failed.';
    }

    const markdown = this.htmlToMarkdown.convert(mainContent);
    const processingTime = performance.now() - startTime;

    // Assess extraction quality
    this.assessExtractionQuality(markdown, processingTime);

    this.cache.set(cacheKey, markdown);
    return markdown;
  }

  assessExtractionQuality(markdown, processingTime) {
    const wordCount = markdown.split(/\s+/).length;
    const hasHeadings = /^#{1,6}\s/.test(markdown);
    const hasLists = /^\s*[-*+]\s|^\s*\d+\.\s/m.test(markdown);
    const hasLinks = /\[.*?\]\(.*?\)/.test(markdown);
    
    let qualityScore = 0;
    
    // Content quantity
    if (wordCount > 100) qualityScore += 2;
    if (wordCount > 300) qualityScore += 2;
    if (wordCount > 500) qualityScore += 1;
    
    // Content structure
    if (hasHeadings) qualityScore += 2;
    if (hasLists) qualityScore += 1;
    if (hasLinks) qualityScore += 1;
    
    // Performance
    if (processingTime < 100) qualityScore += 1;
    
    // Determine quality level
    if (qualityScore >= 7) this.extractionQuality = 'excellent';
    else if (qualityScore >= 5) this.extractionQuality = 'good';
    else if (qualityScore >= 3) this.extractionQuality = 'fair';
    else this.extractionQuality = 'poor';
  }

  // Get current URL with normalization
  getUrl() {
    // Remove tracking parameters
    const url = new URL(window.location.href);
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 
                           'fbclid', 'gclid', 'ref', 'source'];
    
    trackingParams.forEach(param => url.searchParams.delete(param));
    
    return url.toString();
  }

  // Utility method for text cleaning
  cleanText(text) {
    return text
      .replace(/\s+/g, ' ')
      .replace(/[\r\n\t]/g, ' ')
      .trim();
  }

  // Main extraction method with comprehensive data
  extractData() {
    const startTime = performance.now();
    
    const data = {
      title: this.getTitle(),
      description: this.getDescription(),
      url: this.getUrl(),
      content: this.getContentAsMarkdown(),
      timestamp: new Date().toISOString(),
      
      // Metadata
      meta: {
        extractionQuality: this.extractionQuality,
        processingTime: performance.now() - startTime,
        wordCount: this.getWordCount(),
        hasImages: this.hasImages(),
        contentType: this.detectContentType(),
        language: this.detectLanguage(),
        readingTime: this.estimateReadingTime()
      }
    };

    // Store performance metrics
    this.performanceMetrics.extractionTime = data.meta.processingTime;
    
    return data;
  }

  getWordCount() {
    const content = this.cache.get('markdown') || '';
    return content.split(/\s+/).filter(word => word.length > 0).length;
  }

  hasImages() {
    const mainContent = this.cache.get('mainContent');
    return mainContent ? mainContent.querySelectorAll('img').length > 0 : false;
  }

  detectContentType() {
    const url = window.location.href;
    const title = this.getTitle().toLowerCase();
    
    // Common content patterns
    if (url.includes('/blog/') || url.includes('/post/')) return 'blog-post';
    if (url.includes('/news/') || url.includes('/article/')) return 'news';
    if (url.includes('/docs/') || url.includes('/documentation/')) return 'documentation';
    if (title.includes('tutorial') || title.includes('how to')) return 'tutorial';
    if (url.includes('/product/') || url.includes('/shop/')) return 'product';
    
    // Analyze content structure
    const mainContent = this.cache.get('mainContent');
    if (mainContent) {
      const hasCodeBlocks = mainContent.querySelectorAll('pre, code').length > 5;
      const hasRecipe = mainContent.querySelector('.recipe, [itemtype*="Recipe"]');
      const hasReview = mainContent.querySelector('.review, [itemtype*="Review"]');
      
      if (hasCodeBlocks) return 'technical';
      if (hasRecipe) return 'recipe';
      if (hasReview) return 'review';
    }
    
    return 'article';
  }

  detectLanguage() {
    const lang = document.documentElement.lang || 
                document.querySelector('meta[http-equiv="content-language"]')?.content ||
                'unknown';
    
    return lang.split('-')[0]; // Get primary language code
  }

  estimateReadingTime() {
    const wordCount = this.getWordCount();
    const averageWPM = 200; // Words per minute
    return Math.ceil(wordCount / averageWPM);
  }

  // Cleanup method
  destroy() {
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    this.cache.clear();
  }
}

// Enhanced HTML to Markdown converter (extends the existing one)
class EnhancedHtmlToMarkdown {
  constructor() {
    this.listDepth = 0;
    this.inList = false;
    this.footnoteCounter = 0;
    this.footnotes = [];
  }

  convert(element) {
    if (!element) return '';
    
    // Performance optimization: clone only if needed
    const workElement = element.cloneNode(true);
    this.preprocessElement(workElement);
    
    let markdown = this.processElement(workElement);
    markdown = this.postprocessMarkdown(markdown);
    
    // Add footnotes if any
    if (this.footnotes.length > 0) {
      markdown += '\n\n---\n\n' + this.footnotes.join('\n');
      this.footnotes = [];
      this.footnoteCounter = 0;
    }
    
    return markdown.trim();
  }

  preprocessElement(element) {
    // Enhanced preprocessing
    this.removeUnwantedElements(element);
    this.normalizeWhitespace(element);
    this.handleSpecialElements(element);
  }

  removeUnwantedElements(element) {
    const unwanted = element.querySelectorAll(`
      script, style, noscript, iframe, embed, object, applet,
      .ads, .advertisement, .social-share, .comments,
      [style*="display: none"], [style*="visibility: hidden"],
      [aria-hidden="true"]
    `);
    
    unwanted.forEach(el => el.remove());
  }

  normalizeWhitespace(element) {
    // Normalize excessive whitespace in text nodes
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    let node;
    while (node = walker.nextNode()) {
      node.textContent = node.textContent.replace(/\s+/g, ' ');
    }
  }

  handleSpecialElements(element) {
    // Convert special elements to more semantic ones
    
    // Handle code elements with language detection
    const codeElements = element.querySelectorAll('pre code');
    codeElements.forEach(code => {
      const language = this.detectCodeLanguage(code);
      if (language) {
        code.setAttribute('data-language', language);
      }
    });
    
    // Handle tables with enhanced formatting
    const tables = element.querySelectorAll('table');
    tables.forEach(table => {
      if (this.isSimpleTable(table)) {
        table.setAttribute('data-simple', 'true');
      }
    });
  }

  detectCodeLanguage(codeElement) {
    // Try to detect programming language
    const className = codeElement.className;
    const languageMatch = className.match(/language-(\w+)|lang-(\w+)|highlight-(\w+)/);
    
    if (languageMatch) {
      return languageMatch[1] || languageMatch[2] || languageMatch[3];
    }
    
    // Basic heuristics based on content
    const code = codeElement.textContent;
    if (code.includes('function') && code.includes('{')) return 'javascript';
    if (code.includes('def ') && code.includes(':')) return 'python';
    if (code.includes('#include') || code.includes('int main')) return 'c';
    if (code.includes('public class') || code.includes('import java')) return 'java';
    
    return null;
  }

  isSimpleTable(table) {
    const rows = table.querySelectorAll('tr');
    return rows.length <= 10 && 
           rows[0]?.querySelectorAll('td, th').length <= 6;
  }

  processElement(element) {
    let result = '';
    
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent.replace(/\s+/g, ' ').trim();
        if (text) {
          result += text + ' ';
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        result += this.convertElement(node);
      }
    }
    
    return result;
  }

  convertElement(element) {
    const tagName = element.tagName.toLowerCase();
    
    // Use enhanced conversion methods
    switch (tagName) {
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
        return this.convertHeading(element);
      case 'p':
        return this.convertParagraph(element);
      case 'a':
        return this.convertLink(element);
      case 'img':
        return this.convertImage(element);
      case 'pre':
        return this.convertCodeBlock(element);
      case 'code':
        return this.convertInlineCode(element);
      case 'blockquote':
        return this.convertBlockquote(element);
      case 'ul': case 'ol':
        return this.convertList(element, tagName);
      case 'table':
        return this.convertTable(element);
      case 'strong': case 'b':
        return `**${this.processElement(element).trim()}**`;
      case 'em': case 'i':
        return `*${this.processElement(element).trim()}*`;
      case 'br':
        return '\n';
      case 'hr':
        return '\n\n---\n\n';
      default:
        return this.processElement(element);
    }
  }

  convertHeading(element) {
    const level = parseInt(element.tagName.charAt(1));
    const text = this.getTextContent(element);
    const prefix = '#'.repeat(level);
    
    return `\n\n${prefix} ${text}\n\n`;
  }

  convertParagraph(element) {
    const content = this.processElement(element).trim();
    return content ? `\n\n${content}\n\n` : '';
  }

  convertLink(element) {
    const href = element.getAttribute('href');
    const text = this.processElement(element).trim();
    
    if (!href || href.startsWith('#')) {
      return text;
    }
    
    // Handle internal vs external links
    const isExternal = href.startsWith('http') && !href.includes(window.location.hostname);
    const linkText = text || href;
    
    if (isExternal && text && text.length > 50) {
      // Convert long external links to footnotes
      this.footnoteCounter++;
      this.footnotes.push(`[${this.footnoteCounter}]: ${href}`);
      return `${text}[${this.footnoteCounter}]`;
    }
    
    return `[${linkText}](${href})`;
  }

  convertImage(element) {
    const src = element.getAttribute('src');
    const alt = element.getAttribute('alt') || '';
    const title = element.getAttribute('title');
    
    if (!src) return '';
    
    let result = `![${alt}](${src}`;
    if (title) result += ` "${title}"`;
    result += ')';
    
    return `\n\n${result}\n\n`;
  }

  convertCodeBlock(element) {
    const codeElement = element.querySelector('code');
    const language = codeElement?.getAttribute('data-language') || '';
    const code = this.getTextContent(element);
    
    return `\n\n\`\`\`${language}\n${code}\n\`\`\`\n\n`;
  }

  convertInlineCode(element) {
    const code = this.getTextContent(element);
    return `\`${code}\``;
  }

  convertBlockquote(element) {
    const content = this.processElement(element).trim();
    const lines = content.split('\n').filter(line => line.trim());
    const quotedLines = lines.map(line => `> ${line}`);
    
    return `\n\n${quotedLines.join('\n')}\n\n`;
  }

  convertList(element, tagName) {
    this.listDepth++;
    this.inList = true;
    
    let result = '\n\n';
    let itemIndex = 1;
    
    for (const child of element.children) {
      if (child.tagName.toLowerCase() === 'li') {
        const indent = '  '.repeat(Math.max(0, this.listDepth - 1));
        const bullet = tagName === 'ol' ? `${itemIndex}.` : '-';
        const itemContent = this.processElement(child).trim();
        
        if (itemContent) {
          result += `${indent}${bullet} ${itemContent}\n`;
          itemIndex++;
        }
      }
    }
    
    this.listDepth--;
    if (this.listDepth === 0) {
      this.inList = false;
    }
    
    return result + '\n';
  }

  convertTable(element) {
    const isSimple = element.hasAttribute('data-simple');
    
    if (!isSimple) {
      // For complex tables, convert to a simpler format
      return this.convertComplexTable(element);
    }
    
    let result = '\n\n';
    const rows = element.querySelectorAll('tr');
    
    if (rows.length === 0) return '';
    
    rows.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td, th');
      const cellContents = Array.from(cells).map(cell => 
        this.getTextContent(cell).trim().replace(/\|/g, '\\|')
      );
      
      result += '| ' + cellContents.join(' | ') + ' |\n';
      
      // Add header separator after first row
      if (rowIndex === 0) {
        result += '| ' + cellContents.map(() => '---').join(' | ') + ' |\n';
      }
    });
    
    return result + '\n';
  }

  convertComplexTable(element) {
    // Convert complex tables to a description list format
    let result = '\n\n**Table Data:**\n\n';
    const rows = element.querySelectorAll('tr');
    
    rows.forEach((row, index) => {
      const cells = row.querySelectorAll('td, th');
      if (cells.length > 0) {
        result += `**Row ${index + 1}:** `;
        const cellData = Array.from(cells).map(cell => this.getTextContent(cell).trim());
        result += cellData.join(' | ') + '\n\n';
      }
    });
    
    return result;
  }

  getTextContent(element) {
    return element.textContent || element.innerText || '';
  }

  postprocessMarkdown(markdown) {
    return markdown
      // Clean up excessive whitespace
      .replace(/\n{4,}/g, '\n\n\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      
      // Fix spacing around formatting
      .replace(/\*\*\s+/g, '**')
      .replace(/\s+\*\*/g, '**')
      .replace(/\*\s+/g, '*')
      .replace(/\s+\*/g, '*')
      
      // Clean up list formatting
      .replace(/^[\s]*-[\s]+$/gm, '')
      .replace(/^[\s]*\d+\.[\s]+$/gm, '')
      
      .trim();
  }
}

// Enhanced message handling with better error recovery
const extractor = new EnhancedWebpageExtractor();

// Message listener with enhanced error handling
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractData') {
    try {
      const data = extractor.extractData();
      sendResponse(data);
    } catch (error) {
      console.error('Content extraction failed:', error);
      sendResponse({
        error: 'Content extraction failed',
        fallbackData: {
          title: document.title || 'Unknown Title',
          description: document.querySelector('meta[name="description"]')?.content || '',
          url: window.location.href,
          content: 'Content extraction encountered an error.',
          timestamp: new Date().toISOString(),
          meta: {
            extractionQuality: 'failed',
            error: error.message
          }
        }
      });
    }
  }
  return true;
});

// Auto-extraction with performance optimization
function performAutoExtraction() {
  // Only auto-extract if page has meaningful content
  if (document.body.textContent.trim().length > 500) {
    try {
      const data = extractor.extractData();
      
      // Only send if extraction quality is reasonable
      if (data.meta.extractionQuality !== 'poor') {
        chrome.runtime.sendMessage({
          action: 'pageDataExtracted',
          data: data
        }).catch(() => {
          // Ignore errors if background script is not ready
        });
      }
    } catch (error) {
      console.warn('Auto-extraction failed:', error);
    }
  }
}

// Optimized page ready detection
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(performAutoExtraction, 500);
  });
} else {
  setTimeout(performAutoExtraction, 100);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  extractor.destroy();
});

// Export for debugging - only if not already exists
if (!window.FeishuInboxExtractor) {
  window.FeishuInboxExtractor = extractor;
}

} // End of main undefined check