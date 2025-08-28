// Popup script for Feishu Inbox extension
class PopupController {
  constructor() {
    this.pageData = null;
    this.includeScreenshot = false;
    this.init();
  }

  async init() {
    await this.extractPageData();
    this.setupEventListeners();
  }

  async extractPageData() {
    try {
      // Get the current active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        throw new Error('No active tab found');
      }

      // Extract data from the content script
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
      
      if (!response) {
        throw new Error('Failed to extract page data');
      }

      this.pageData = response;
      this.displayPageData();
      this.showMainInterface();
    } catch (error) {
      console.error('Error extracting page data:', error);
      this.showError('Failed to extract page data. Please refresh the page and try again.');
    }
  }

  displayPageData() {
    if (!this.pageData) return;

    document.getElementById('title-preview').textContent = this.pageData.title || 'No title';
    document.getElementById('description-preview').textContent = this.pageData.description || 'No description';
    document.getElementById('url-preview').textContent = this.pageData.url || 'No URL';
    
    // Show first 200 characters of content
    const contentPreview = this.pageData.content || 'No content';
    const truncated = contentPreview.length > 200 ? contentPreview.substring(0, 200) + '...' : contentPreview;
    document.getElementById('content-preview').textContent = truncated;
  }

  setupEventListeners() {
    // Save button
    document.getElementById('save-btn').addEventListener('click', () => {
      this.saveToFeishu();
    });

    // Screenshot toggle button
    document.getElementById('screenshot-btn').addEventListener('click', (e) => {
      this.includeScreenshot = !this.includeScreenshot;
      e.target.textContent = this.includeScreenshot ? 'Screenshot Included ✓' : 'Include Screenshot';
      e.target.classList.toggle('btn-primary', this.includeScreenshot);
      e.target.classList.toggle('btn-secondary', !this.includeScreenshot);
    });

    // Open table button
    document.getElementById('open-table-btn').addEventListener('click', () => {
      chrome.tabs.create({
        url: 'https://xiangyangqiaomu.feishu.cn/base/SvZEb1irRawBEsseAUGcFvv4nbe?table=tblJlIKUL573YWjk&view=vewSl681bS'
      });
    });

    // Retry button
    document.getElementById('retry-btn').addEventListener('click', () => {
      this.showLoading();
      this.extractPageData();
    });

    // Settings button
    document.getElementById('settings-btn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  async saveToFeishu() {
    try {
      this.showLoading('Saving to Feishu...');

      let screenshotData = null;
      if (this.includeScreenshot) {
        screenshotData = await this.captureScreenshot();
      }

      const result = await chrome.runtime.sendMessage({
        action: 'saveToFeishu',
        data: {
          ...this.pageData,
          screenshot: screenshotData
        }
      });

      if (result.success) {
        this.showSuccess();
      } else {
        throw new Error(result.error || 'Failed to save to Feishu');
      }
    } catch (error) {
      console.error('Error saving to Feishu:', error);
      this.showError(error.message || 'Failed to save to Feishu. Please try again.');
    }
  }

  async captureScreenshot() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      
      // Convert data URL to blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      return {
        blob: blob,
        filename: `screenshot-${Date.now()}.png`,
        dataUrl: dataUrl
      };
    } catch (error) {
      console.error('Error capturing screenshot:', error);
      return null;
    }
  }

  showLoading(message = 'Extracting page content...') {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('main-interface').style.display = 'none';
    document.getElementById('success-state').style.display = 'none';
    document.getElementById('error-state').style.display = 'none';
    document.querySelector('.loading p').textContent = message;
  }

  showMainInterface() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('main-interface').style.display = 'block';
    document.getElementById('success-state').style.display = 'none';
    document.getElementById('error-state').style.display = 'none';
  }

  showSuccess() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('main-interface').style.display = 'none';
    document.getElementById('success-state').style.display = 'block';
    document.getElementById('error-state').style.display = 'none';
  }

  showError(message) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('main-interface').style.display = 'none';
    document.getElementById('success-state').style.display = 'none';
    document.getElementById('error-state').style.display = 'block';
    document.getElementById('error-message').textContent = message;
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});