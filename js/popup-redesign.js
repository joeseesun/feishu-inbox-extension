/**
 * Feishu Inbox - Redesigned Popup Controller
 * Design Philosophy: Anticipate, Don't Ask
 * @author The Obsessive Designer
 */

class FeishuInboxPopup {
  constructor() {
    this.state = {
      pageData: null,
      isAnalyzing: true,
      isCollecting: false,
      showOptions: false,
      error: null
    };
    
    this.elements = this.initializeElements();
    this.settings = {
      autoCollectDelay: 1000,
      defaultCollectionType: 'smart', // smart, text-only, with-screenshot
      showOptionsOnClick: true
    };
    
    this.init();
  }

  initializeElements() {
    return {
      // Header elements
      siteTitle: document.getElementById('siteTitle'),
      siteUrl: document.getElementById('siteUrl'),
      statusIndicator: document.getElementById('statusIndicator'),
      
      // Main action
      quickCollectBtn: document.getElementById('quickCollectBtn'),
      actionOptions: document.getElementById('actionOptions'),
      
      // Action buttons
      collectWithScreenshot: document.getElementById('collectWithScreenshot'),
      collectTextOnly: document.getElementById('collectTextOnly'),
      collectAsMarkdown: document.getElementById('collectAsMarkdown'),
      openSettings: document.getElementById('openSettings'),
      
      // State screens
      progressState: document.getElementById('progressState'),
      progressText: document.getElementById('progressText'),
      successState: document.getElementById('successState'),
      errorState: document.getElementById('errorState'),
      errorMessage: document.getElementById('errorMessage'),
      
      // Action buttons in states
      openTableBtn: document.getElementById('openTableBtn'),
      retryBtn: document.getElementById('retryBtn'),
      
      // Footer
      settingsBtn: document.getElementById('settingsBtn'),
      historyBtn: document.getElementById('historyBtn')
    };
  }

  async init() {
    // Load user settings
    await this.loadSettings();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Start page analysis immediately
    this.startPageAnalysis();
    
    // Add ripple effect to main button
    this.addRippleEffect(this.elements.quickCollectBtn);
  }

  setupEventListeners() {
    // Main collect button
    this.elements.quickCollectBtn.addEventListener('click', this.handleQuickCollect.bind(this));
    
    // Action option buttons
    this.elements.collectWithScreenshot.addEventListener('click', () => {
      this.collectPage('with-screenshot');
    });
    
    this.elements.collectTextOnly.addEventListener('click', () => {
      this.collectPage('text-only');
    });
    
    this.elements.collectAsMarkdown.addEventListener('click', () => {
      this.collectPage('markdown');
    });
    
    this.elements.openSettings.addEventListener('click', this.openSettings.bind(this));
    
    // State action buttons
    this.elements.openTableBtn.addEventListener('click', this.openTable.bind(this));
    this.elements.retryBtn.addEventListener('click', this.handleRetry.bind(this));
    
    // Footer buttons
    this.elements.settingsBtn.addEventListener('click', this.openSettings.bind(this));
    this.elements.historyBtn.addEventListener('click', this.showHistory.bind(this));
    
    // Keyboard shortcuts
    document.addEventListener('keydown', this.handleKeyboard.bind(this));
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.sync.get(['feishuInboxSettings']);
      if (result.feishuInboxSettings) {
        this.settings = { ...this.settings, ...result.feishuInboxSettings };
      }
    } catch (error) {
      console.log('Could not load settings, using defaults');
    }
  }

  async startPageAnalysis() {
    this.setState({ isAnalyzing: true });
    this.updateUI();
    
    try {
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        throw new Error('无法获取当前标签页');
      }

      // Update header with tab info immediately
      this.updateSiteInfo(tab);
      
      // Extract page data
      const pageData = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
      
      if (!pageData) {
        throw new Error('无法提取页面内容');
      }

      this.setState({ 
        pageData, 
        isAnalyzing: false,
        error: null 
      });
      
      // Auto-collect if setting is enabled
      if (this.settings.autoCollectDelay > 0 && this.settings.defaultCollectionType === 'smart') {
        setTimeout(() => {
          if (!this.state.isCollecting && !this.state.showOptions) {
            this.collectPage('smart');
          }
        }, this.settings.autoCollectDelay);
      }
      
    } catch (error) {
      console.error('Page analysis failed:', error);
      this.setState({ 
        isAnalyzing: false, 
        error: error.message || '页面分析失败' 
      });
    }
    
    this.updateUI();
  }

  updateSiteInfo(tab) {
    // Update site info immediately for better perceived performance
    if (tab.title) {
      this.elements.siteTitle.textContent = tab.title;
    }
    
    if (tab.url) {
      try {
        const url = new URL(tab.url);
        this.elements.siteUrl.textContent = url.hostname;
      } catch {
        this.elements.siteUrl.textContent = tab.url;
      }
    }
    
    // Update favicon if available
    if (tab.favIconUrl) {
      const favicon = document.querySelector('.favicon-placeholder');
      if (favicon) {
        favicon.style.backgroundImage = `url(${tab.favIconUrl})`;
        favicon.style.backgroundSize = 'contain';
        favicon.style.backgroundRepeat = 'no-repeat';
        favicon.style.backgroundPosition = 'center';
        favicon.style.background = 'none';
      }
    }
  }

  handleQuickCollect() {
    if (this.state.isAnalyzing || this.state.isCollecting) return;
    
    if (this.state.error) {
      this.handleRetry();
      return;
    }
    
    if (this.settings.showOptionsOnClick && !this.state.showOptions) {
      this.showActionOptions();
    } else {
      this.collectPage(this.settings.defaultCollectionType);
    }
  }

  showActionOptions() {
    this.setState({ showOptions: true });
    this.elements.actionOptions.classList.add('visible');
    
    // Change button text
    this.elements.quickCollectBtn.querySelector('.collect-text').textContent = '选择方式';
    
    // Hide options after 5 seconds if no action taken
    setTimeout(() => {
      if (this.state.showOptions && !this.state.isCollecting) {
        this.hideActionOptions();
      }
    }, 5000);
  }

  hideActionOptions() {
    this.setState({ showOptions: false });
    this.elements.actionOptions.classList.remove('visible');
    this.elements.quickCollectBtn.querySelector('.collect-text').textContent = '快速收集';
  }

  async collectPage(type = 'smart') {
    if (this.state.isCollecting || !this.state.pageData) return;
    
    this.setState({ isCollecting: true });
    this.showProgressState('正在收集页面内容...');
    
    try {
      let collectionData = { ...this.state.pageData };
      
      // Handle different collection types
      switch (type) {
        case 'with-screenshot':
          this.updateProgressText('正在捕获截图...');
          collectionData.screenshot = await this.captureScreenshot();
          break;
          
        case 'text-only':
          // Remove any HTML formatting, keep only text
          collectionData.content = this.extractPlainText(collectionData.content);
          delete collectionData.screenshot;
          break;
          
        case 'markdown':
          // Content is already in markdown format
          delete collectionData.screenshot;
          break;
          
        case 'smart':
        default:
          // Intelligent decision based on content
          if (this.shouldIncludeScreenshot(collectionData)) {
            this.updateProgressText('正在智能捕获截图...');
            collectionData.screenshot = await this.captureScreenshot();
          }
          break;
      }
      
      this.updateProgressText('正在保存到飞书...');
      
      // Save to Feishu
      const result = await chrome.runtime.sendMessage({
        action: 'saveToFeishu',
        data: collectionData
      });

      if (result.success) {
        this.showSuccessState();
        
        // Store in history
        await this.addToHistory(collectionData);
        
        // Auto-close after success (optional)
        if (this.settings.autoCloseAfterSuccess) {
          setTimeout(() => {
            window.close();
          }, 2000);
        }
      } else {
        throw new Error(result.error || '保存失败');
      }
      
    } catch (error) {
      console.error('Collection failed:', error);
      this.showErrorState(error.message || '收集失败，请重试');
    }
    
    this.setState({ isCollecting: false });
  }

  async captureScreenshot() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png', quality: 90 });
      
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      return {
        blob: blob,
        filename: `screenshot-${Date.now()}.png`,
        dataUrl: dataUrl
      };
    } catch (error) {
      console.warn('Screenshot capture failed:', error);
      return null;
    }
  }

  extractPlainText(markdown) {
    return markdown
      .replace(/#{1,6}\s/g, '') // Remove headers
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1') // Remove italic
      .replace(/`(.*?)`/g, '$1') // Remove code
      .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Remove links, keep text
      .replace(/!\[.*?\]\(.*?\)/g, '') // Remove images
      .replace(/>\s/g, '') // Remove blockquotes
      .replace(/^\s*[-\*\+]\s/gm, '') // Remove list bullets
      .replace(/^\s*\d+\.\s/gm, '') // Remove numbered lists
      .replace(/\n{3,}/g, '\n\n') // Normalize line breaks
      .trim();
  }

  shouldIncludeScreenshot(data) {
    // Smart logic to decide if screenshot is valuable
    const contentLength = data.content ? data.content.length : 0;
    const hasImages = data.content && data.content.includes('![');
    const isShortContent = contentLength < 500;
    
    // Include screenshot if:
    // - Content is short (likely a single post/tweet)
    // - Content has images (visual context important)
    // - Content is from visual platforms
    const visualDomains = ['instagram.com', 'pinterest.com', 'dribbble.com', 'behance.net'];
    const isVisualSite = visualDomains.some(domain => data.url.includes(domain));
    
    return isShortContent || hasImages || isVisualSite;
  }

  async addToHistory(data) {
    try {
      const result = await chrome.storage.local.get(['collectionHistory']);
      const history = result.collectionHistory || [];
      
      const historyItem = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        title: data.title,
        url: data.url,
        contentLength: data.content ? data.content.length : 0,
        hasScreenshot: !!data.screenshot
      };
      
      history.unshift(historyItem);
      
      // Keep only last 100 items
      if (history.length > 100) {
        history.splice(100);
      }
      
      await chrome.storage.local.set({ collectionHistory: history });
    } catch (error) {
      console.warn('Could not save to history:', error);
    }
  }

  handleRetry() {
    this.hideAllStates();
    this.setState({ error: null });
    this.startPageAnalysis();
  }

  openTable() {
    chrome.tabs.create({
      url: 'https://xiangyangqiaomu.feishu.cn/base/SvZEb1irRawBEsseAUGcFvv4nbe?table=tblJlIKUL573YWjk&view=vewSl681bS'
    });
  }

  openSettings() {
    chrome.runtime.openOptionsPage();
  }

  showHistory() {
    // TODO: Implement history modal or redirect to options page
    this.openSettings();
  }

  handleKeyboard(event) {
    if (event.metaKey || event.ctrlKey) {
      switch (event.key) {
        case 'Enter':
          event.preventDefault();
          this.handleQuickCollect();
          break;
        case ',':
          event.preventDefault();
          this.openSettings();
          break;
      }
    }
    
    if (event.key === 'Escape') {
      if (this.state.showOptions) {
        this.hideActionOptions();
      } else {
        window.close();
      }
    }
  }

  // UI State Management
  setState(newState) {
    this.state = { ...this.state, ...newState };
  }

  updateUI() {
    // Update status indicator
    const indicator = this.elements.statusIndicator;
    indicator.className = 'status-indicator';
    
    if (this.state.isAnalyzing) {
      indicator.classList.add('analyzing');
      this.elements.siteTitle.classList.add('loading');
    } else if (this.state.error) {
      indicator.classList.add('error');
      this.elements.siteTitle.classList.remove('loading');
    } else {
      indicator.classList.add('ready');
      this.elements.siteTitle.classList.remove('loading');
    }
    
    // Update main button
    const btn = this.elements.quickCollectBtn;
    if (this.state.isAnalyzing) {
      btn.disabled = true;
      btn.querySelector('.collect-text').textContent = '分析中...';
    } else if (this.state.error) {
      btn.disabled = false;
      btn.querySelector('.collect-text').textContent = '重试';
    } else {
      btn.disabled = false;
      btn.querySelector('.collect-text').textContent = '快速收集';
    }
    
    // Update page title with actual data if available
    if (this.state.pageData && this.state.pageData.title) {
      this.elements.siteTitle.textContent = this.state.pageData.title;
    }
  }

  showProgressState(text) {
    this.hideAllStates();
    this.updateProgressText(text);
    this.elements.progressState.style.display = 'flex';
  }

  showSuccessState() {
    this.hideAllStates();
    this.elements.successState.style.display = 'flex';
  }

  showErrorState(message) {
    this.hideAllStates();
    this.elements.errorMessage.textContent = message;
    this.elements.errorState.style.display = 'flex';
  }

  hideAllStates() {
    this.elements.progressState.style.display = 'none';
    this.elements.successState.style.display = 'none';
    this.elements.errorState.style.display = 'none';
  }

  updateProgressText(text) {
    this.elements.progressText.textContent = text;
  }

  // Micro-interactions
  addRippleEffect(button) {
    button.classList.add('ripple');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new FeishuInboxPopup();
});

// Handle any unhandled errors gracefully
window.addEventListener('error', (event) => {
  console.error('Popup error:', event.error);
  // Could show a generic error message to user
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Could show a generic error message to user
});