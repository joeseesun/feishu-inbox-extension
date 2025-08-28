// Content script for extracting webpage data
class WebpageExtractor {
  constructor() {
    this.htmlToMarkdown = new HtmlToMarkdown();
  }

  // Extract title from various sources
  getTitle() {
    // Try og:title first
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && ogTitle.content) {
      return ogTitle.content.trim();
    }

    // Try title tag
    const titleTag = document.querySelector('title');
    if (titleTag && titleTag.textContent) {
      return titleTag.textContent.trim();
    }

    // Try h1 tag
    const h1 = document.querySelector('h1');
    if (h1 && h1.textContent) {
      return h1.textContent.trim();
    }

    return document.title || 'Untitled';
  }

  // Extract description from various sources
  getDescription() {
    // Try og:description first
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription && ogDescription.content) {
      return ogDescription.content.trim();
    }

    // Try meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription && metaDescription.content) {
      return metaDescription.content.trim();
    }

    // Try first paragraph
    const firstP = document.querySelector('p');
    if (firstP && firstP.textContent) {
      const text = firstP.textContent.trim();
      return text.length > 160 ? text.substring(0, 160) + '...' : text;
    }

    return '';
  }

  // Get current URL
  getUrl() {
    return window.location.href;
  }

  // Extract main content and convert to markdown
  getContentAsMarkdown() {
    // Try to find main content areas
    const contentSelectors = [
      'main',
      'article',
      '[role="main"]',
      '.main-content',
      '.content',
      '.post-content',
      '.article-content',
      '.entry-content',
      '#content',
      '#main'
    ];

    let contentElement = null;
    for (const selector of contentSelectors) {
      contentElement = document.querySelector(selector);
      if (contentElement) break;
    }

    // If no main content found, use body but filter out nav, header, footer, sidebar
    if (!contentElement) {
      contentElement = document.body.cloneNode(true);
      const elementsToRemove = contentElement.querySelectorAll('nav, header, footer, aside, .sidebar, .nav, .navigation, .menu, .ads, .advertisement, script, style, noscript');
      elementsToRemove.forEach(el => el.remove());
    }

    return this.htmlToMarkdown.convert(contentElement);
  }

  // Extract all data
  extractData() {
    return {
      title: this.getTitle(),
      description: this.getDescription(),
      url: this.getUrl(),
      content: this.getContentAsMarkdown(),
      timestamp: new Date().toISOString()
    };
  }
}

// Enhanced HTML to Markdown converter
class HtmlToMarkdown {
  constructor() {
    this.listDepth = 0;
    this.inList = false;
  }

  convert(element) {
    if (!element) return '';
    
    // Clone element to avoid modifying original
    const clonedElement = element.cloneNode(true);
    
    // Clean up the element first
    this.cleanupElement(clonedElement);
    
    // Convert to markdown
    let markdown = this.processElement(clonedElement);
    
    // Clean up markdown
    markdown = this.cleanupMarkdown(markdown);
    
    return markdown.trim();
  }

  cleanupElement(element) {
    // Remove script, style, and other non-content elements
    const elementsToRemove = element.querySelectorAll('script, style, noscript, iframe, embed, object');
    elementsToRemove.forEach(el => el.remove());
    
    // Remove elements with display: none
    const hiddenElements = element.querySelectorAll('*');
    hiddenElements.forEach(el => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') {
        el.remove();
      }
    });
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
    
    switch (tagName) {
      case 'h1':
        return `\n\n# ${this.getTextContent(element)}\n\n`;
      case 'h2':
        return `\n\n## ${this.getTextContent(element)}\n\n`;
      case 'h3':
        return `\n\n### ${this.getTextContent(element)}\n\n`;
      case 'h4':
        return `\n\n#### ${this.getTextContent(element)}\n\n`;
      case 'h5':
        return `\n\n##### ${this.getTextContent(element)}\n\n`;
      case 'h6':
        return `\n\n###### ${this.getTextContent(element)}\n\n`;
      case 'p':
        const pContent = this.processElement(element);
        return pContent ? `\n\n${pContent.trim()}\n\n` : '';
      case 'br':
        return '\n';
      case 'strong':
      case 'b':
        const strongText = this.processElement(element);
        return strongText ? `**${strongText.trim()}**` : '';
      case 'em':
      case 'i':
        const emText = this.processElement(element);
        return emText ? `*${emText.trim()}*` : '';
      case 'code':
        return `\`${this.getTextContent(element)}\``;
      case 'pre':
        const preContent = this.getTextContent(element);
        const codeElement = element.querySelector('code');
        const language = codeElement ? this.getCodeLanguage(codeElement) : '';
        return `\n\n\`\`\`${language}\n${preContent}\n\`\`\`\n\n`;
      case 'blockquote':
        const quoteContent = this.processElement(element);
        return quoteContent ? `\n\n> ${quoteContent.trim().replace(/\n/g, '\n> ')}\n\n` : '';
      case 'a':
        const href = element.getAttribute('href');
        const linkText = this.processElement(element);
        if (href && linkText) {
          return `[${linkText.trim()}](${href})`;
        }
        return linkText || '';
      case 'img':
        const src = element.getAttribute('src');
        const alt = element.getAttribute('alt') || '';
        return src ? `![${alt}](${src})` : '';
      case 'ul':
      case 'ol':
        return this.convertList(element, tagName);
      case 'li':
        return this.convertListItem(element);
      case 'table':
        return this.convertTable(element);
      case 'hr':
        return '\n\n---\n\n';
      case 'div':
      case 'section':
      case 'article':
      case 'main':
      case 'aside':
        const divContent = this.processElement(element);
        return divContent ? `${divContent}` : '';
      default:
        return this.processElement(element);
    }
  }

  convertList(element, tagName) {
    this.listDepth++;
    this.inList = true;
    
    let result = '\n\n';
    let itemIndex = 1;
    
    for (const child of element.children) {
      if (child.tagName.toLowerCase() === 'li') {
        const indent = '  '.repeat(this.listDepth - 1);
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

  convertListItem(element) {
    return this.processElement(element);
  }

  convertTable(element) {
    // Simple table conversion
    let result = '\n\n';
    const rows = element.querySelectorAll('tr');
    
    if (rows.length === 0) return '';
    
    rows.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td, th');
      const cellContents = Array.from(cells).map(cell => this.getTextContent(cell).trim());
      
      result += '| ' + cellContents.join(' | ') + ' |\n';
      
      // Add header separator after first row
      if (rowIndex === 0) {
        result += '| ' + cellContents.map(() => '---').join(' | ') + ' |\n';
      }
    });
    
    return result + '\n';
  }

  getTextContent(element) {
    return element.textContent || element.innerText || '';
  }

  getCodeLanguage(codeElement) {
    const className = codeElement.className;
    const match = className.match(/language-(\w+)/);
    return match ? match[1] : '';
  }

  cleanupMarkdown(markdown) {
    // Remove excessive whitespace
    markdown = markdown.replace(/\n{3,}/g, '\n\n');
    
    // Fix spacing around inline elements
    markdown = markdown.replace(/\s+\*\*/g, ' **');
    markdown = markdown.replace(/\*\*\s+/g, '** ');
    markdown = markdown.replace(/\s+\*/g, ' *');
    markdown = markdown.replace(/\*\s+/g, '* ');
    
    // Clean up line breaks
    markdown = markdown.replace(/[ \t]+\n/g, '\n');
    
    return markdown;
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractData') {
    const extractor = new WebpageExtractor();
    const data = extractor.extractData();
    sendResponse(data);
  }
  return true;
});

// Auto-extract data when page loads (for background processing)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      const extractor = new WebpageExtractor();
      const data = extractor.extractData();
      // Store extracted data for later use
      chrome.runtime.sendMessage({
        action: 'pageDataExtracted',
        data: data
      });
    }, 1000);
  });
} else {
  setTimeout(() => {
    const extractor = new WebpageExtractor();
    const data = extractor.extractData();
    chrome.runtime.sendMessage({
      action: 'pageDataExtracted',
      data: data
    });
  }, 1000);
}