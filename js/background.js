// Background script for Feishu API integration
console.log('🚀 Background script loaded at:', new Date().toISOString());
console.log('🚀 Chrome extension APIs available:', {
  tabs: !!chrome.tabs,
  action: !!chrome.action,
  runtime: !!chrome.runtime,
  storage: !!chrome.storage
});

class FeishuAPI {
  constructor(settings = {}) {
    this.baseURL = 'https://open.feishu.cn/open-apis';
    // Use settings from options page, no hardcoded fallbacks
    this.appId = settings.appId || '';
    this.appSecret = settings.appSecret || '';
    this.appToken = settings.appToken || '';
    this.tableId = settings.tableId || '';
    this.tenantAccessToken = null;
    this.tokenExpiresAt = null;
  }

  // Update credentials dynamically
  updateSettings(settings) {
    this.appId = settings.appId;
    this.appSecret = settings.appSecret;
    this.appToken = settings.appToken;
    this.tableId = settings.tableId;
    // Invalidate existing token
    this.tenantAccessToken = null;
    this.tokenExpiresAt = null;
  }

  // Get tenant access token
  async getTenantAccessToken() {
    // Check if we have a valid token
    if (this.tenantAccessToken && this.tokenExpiresAt && Date.now() < this.tokenExpiresAt) {
      console.log('✅ Using cached token');
      return this.tenantAccessToken;
    }

    console.log('🔑 Getting new access token...');
    console.log('📋 API credentials check:', {
      appId: this.appId ? '***' : 'MISSING',
      appSecret: this.appSecret ? '***' : 'MISSING',
      hasAppId: !!this.appId,
      hasAppSecret: !!this.appSecret
    });

    if (!this.appId || !this.appSecret) {
      throw new Error('Missing app_id or app_secret');
    }

    try {
      const requestBody = {
        app_id: this.appId,
        app_secret: this.appSecret
      };
      
      const url = `${this.baseURL}/auth/v3/tenant_access_token/internal`;
      console.log('📤 Sending auth request to:', url);
      console.log('📤 Request body:', requestBody);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify(requestBody)
      });
      
      if (!response.ok) {
        console.error('❌ HTTP Error:', response.status, response.statusText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log('📥 Auth response status:', response.status);
      console.log('📥 Auth response headers:', Object.fromEntries(response.headers.entries()));
      
      // 先获取原始文本，检查是否是有效JSON
      const responseText = await response.text();
      console.log('📋 Raw response text:', responseText);
      
      let result;
      try {
        result = JSON.parse(responseText);
        console.log('📋 Parsed JSON result:', result);
      } catch (parseError) {
        console.error('❌ JSON解析失败:', parseError);
        console.error('❌ 响应内容不是有效JSON:', responseText);
        throw new Error(`API响应格式错误: ${responseText.substring(0, 100)}`);
      }
      
      if (result.code !== 0) {
        throw new Error(`Failed to get access token: ${result.msg || result.message || 'Unknown error'}`);
      }

      this.tenantAccessToken = result.tenant_access_token;
      // Token expires in 2 hours, set expiration time to 1.5 hours from now
      this.tokenExpiresAt = Date.now() + (1.5 * 60 * 60 * 1000);
      
      console.log('✅ Successfully got access token');
      return this.tenantAccessToken;
    } catch (error) {
      console.error('💥 Error getting tenant access token:', error);
      throw error;
    }
  }

  // Upload file to Feishu Drive (for bitable attachments)
  async uploadFile(fileBlob, filename) {
    try {
      const token = await this.getTenantAccessToken();
      
      console.log('📤 Uploading screenshot to Feishu Drive...', {
        filename: filename,
        size: Math.round(fileBlob.size / 1024) + 'KB'
      });

      // Step 1: Upload file to Feishu Drive with correct parameters
      const formData = new FormData();
      formData.append('file', fileBlob, filename);
      formData.append('file_name', filename);
      formData.append('parent_type', 'bitable_image'); // Correct type for bitable images
      formData.append('parent_node', this.appToken); // Use app token as parent
      formData.append('size', fileBlob.size.toString()); // Required by API

      const response = await fetch(`${this.baseURL}/drive/v1/medias/upload_all`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      // 先获取原始文本，检查是否是有效JSON
      const responseText = await response.text();
      console.log('📋 File upload response text:', responseText.substring(0, 200) + '...');
      
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ File upload JSON parsing failed:', parseError);
        throw new Error(`Invalid JSON response from file upload: ${responseText.substring(0, 100)}`);
      }
      
      if (result.code !== 0) {
        throw new Error(`File upload API error: ${result.msg || result.message || 'Unknown error'}`);
      }
      
      if (!result.data?.file_token) {
        throw new Error('File upload succeeded but no file_token returned');
      }
      
      console.log('✅ Screenshot uploaded successfully:', {
        file_token: result.data.file_token.substring(0, 20) + '...',
        filename: filename,
        response_code: result.code
      });

      return result.data.file_token;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  // Save record to Feishu bitable
  async saveRecord(data) {
    try {
      const token = await this.getTenantAccessToken();
      
      // Prepare record data
      const recordData = {
        fields: {
          'Title': data.title || '',
          'Description': data.description || '',
          'URL': data.url || '',
          'Content': data.content || ''
        }
      };

      // Handle screenshot attachment - this is the critical part
      if (data.screenshot) {
        try {
          console.log('🖼️ Starting screenshot upload process...');
          console.log('🖼️ Screenshot blob info:', {
            size: data.screenshot.blob.size,
            type: data.screenshot.blob.type,
            filename: data.screenshot.filename
          });
          
          // Upload file to Feishu Drive first
          const fileToken = await this.uploadFile(data.screenshot.blob, data.screenshot.filename);
          
          if (!fileToken) {
            throw new Error('Upload succeeded but no file_token received');
          }
          
          // Format attachment field according to Feishu Bitable spec
          recordData.fields['Screenshot'] = [{
            file_token: fileToken,
            name: data.screenshot.filename,
            type: 'image',
            size: data.screenshot.blob.size,
            url: '' // Will be filled by Feishu
          }];
          
          console.log('✅ Screenshot attachment prepared for bitable:', {
            file_token: fileToken.substring(0, 20) + '...',
            filename: data.screenshot.filename,
            size_kb: Math.round(data.screenshot.blob.size / 1024)
          });
          
        } catch (uploadError) {
          console.error('❌ Screenshot upload process failed:', {
            error: uploadError.message,
            stack: uploadError.stack?.substring(0, 200),
            screenshot_size: data.screenshot ? Math.round(data.screenshot.blob.size / 1024) + 'KB' : 'N/A',
            filename: data.screenshot?.filename || 'N/A'
          });
          
          // Critical: Don't let screenshot failure block content saving
          console.log('⚠️ Continuing without screenshot - content is more important');
        }
      } else {
        console.log('ℹ️ No screenshot captured, saving text content only');
      }

      // Create record in bitable
      const response = await fetch(`${this.baseURL}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify(recordData)
      });

      const result = await response.json();
      
      if (result.code !== 0) {
        throw new Error(`Failed to save record: ${result.msg}`);
      }

      return result.data.record;
    } catch (error) {
      console.error('Error saving record:', error);
      throw error;
    }
  }

  // Get table fields (for debugging and connection testing)
  async getTableFields() {
    try {
      console.log('Getting tenant access token...');
      const token = await this.getTenantAccessToken();
      console.log('Token obtained, fetching table fields...');
      
      const url = `${this.baseURL}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/fields`;
      console.log('Requesting:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('Response status:', response.status);
      const result = await response.json();
      console.log('API response:', result);
      
      if (result.code !== 0) {
        throw new Error(`Failed to get table fields: ${result.msg || result.message}`);
      }

      return result.data.items;
    } catch (error) {
      console.error('Error getting table fields:', error);
      throw error;
    }
  }
}

// Background script message handling
let feishuAPI = new FeishuAPI();

// Load user settings on startup
async function loadUserSettings() {
  try {
    console.log('🔄 Loading user settings...');
    
    // Try sync first, then local
    const syncResult = await chrome.storage.sync.get(['feishuInboxSettings']);
    console.log('📦 Sync storage result:', syncResult);
    
    const localResult = await chrome.storage.local.get(['feishuInboxSettings']);
    console.log('📦 Local storage result:', localResult);
    
    // Use sync if available, otherwise local
    const result = syncResult.feishuInboxSettings ? syncResult : localResult;
    
    if (result.feishuInboxSettings) {
      console.log('✅ Found settings, updating API:', {
        appId: result.feishuInboxSettings.appId ? '***' : 'empty',
        appSecret: result.feishuInboxSettings.appSecret ? '***' : 'empty',
        appToken: result.feishuInboxSettings.appToken || 'empty',
        tableId: result.feishuInboxSettings.tableId || 'empty'
      });
      feishuAPI.updateSettings(result.feishuInboxSettings);
    } else {
      console.warn('❌ No settings found in either sync or local storage!');
    }
  } catch (error) {
    console.error('💥 Could not load user settings:', error);
  }
}

// Initialize with user settings
loadUserSettings();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveToFeishu') {
    // Handle async operation
    (async () => {
      try {
        // Show saving badge
        await showBadge('...', '#2196F3'); // Blue dots for saving
        
        // Ensure we have latest settings
        await loadUserSettings();
        const result = await feishuAPI.saveRecord(request.data);
        
        // Show success badge
        await showBadge('✓', '#4CAF50'); // Green checkmark for success
        
        sendResponse({ success: true, data: result });
      } catch (error) {
        // Show error badge
        await showBadge('✗', '#F44336'); // Red X for error
        
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    // Return true to indicate we will respond asynchronously
    return true;
  }
  
  if (request.action === 'toggleBookmark') {
    // Handle bookmark toggle
    (async () => {
      try {
        const isBookmarked = await toggleBookmark(request.pageData);
        sendResponse({ success: true, isBookmarked });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true;
  }
  
  if (request.action === 'checkBookmarkStatus') {
    // Check if page is bookmarked
    (async () => {
      try {
        const isBookmarked = await isPageBookmarked(request.url);
        sendResponse({ success: true, isBookmarked });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true;
  }

  if (request.action === 'testConnection') {
    console.log('🔥 Background received testConnection request:', {
      appId: request.settings.appId ? '***' : 'missing',
      appSecret: request.settings.appSecret ? '***' : 'missing',
      tableUrl: request.settings.tableUrl || 'missing'
    });
    
    // Test connection with provided settings
    (async () => {
      try {
        // 解析tableUrl
        let appToken = '';
        let tableId = '';
        
        if (request.settings.tableUrl) {
          try {
            const url = new URL(request.settings.tableUrl);
            const pathParts = url.pathname.split('/');
            if (pathParts.length >= 3 && pathParts[1] === 'base') {
              appToken = pathParts[2];
              const tableParam = url.searchParams.get('table');
              if (tableParam) {
                tableId = tableParam;
              }
            }
          } catch (parseError) {
            console.error('URL解析错误:', parseError);
            throw new Error('多维表格URL格式不正确');
          }
        }
        
        const testSettings = {
          ...request.settings,
          appToken: appToken,
          tableId: tableId
        };
        
        console.log('🚀 Creating test API instance with:', {
          appId: testSettings.appId ? '***' : 'missing',
          appSecret: testSettings.appSecret ? '***' : 'missing',
          appToken: testSettings.appToken || 'missing',
          tableId: testSettings.tableId || 'missing'
        });
        
        // Create test API instance with provided settings
        const testAPI = new FeishuAPI(testSettings);
        
        console.log('🔍 Testing by getting access token first...');
        // Just test getting access token first
        const token = await testAPI.getTenantAccessToken();
        console.log('✅ Got access token successfully');
        
        sendResponse({ success: true, message: 'API连接成功' });
      } catch (error) {
        console.error('💥 Connection test error:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true;
  }

  if (request.action === 'getTableFields') {
    // Debug helper
    (async () => {
      try {
        const fields = await feishuAPI.getTableFields();
        sendResponse({ success: true, data: fields });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    return true;
  }

  if (request.action === 'pageDataExtracted') {
    // Store page data for later use if needed
    console.log('Page data extracted:', request.data);
  }
});

/**
 * Show a badge on the extension icon with the specified text and color
 * @param {string} text - The text to display on the badge
 * @param {string} color - The background color of the badge
 */
async function showBadge(text, color) {
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
  
  // Reset badge after 2.5 seconds
  setTimeout(async () => {
    await chrome.action.setBadgeText({ text: '' });
  }, 2500);
}

/**
 * Check if current page is bookmarked in Feishu table
 * @param {string} url - The URL to check
 * @returns {boolean} Whether the page is bookmarked
 */
async function isPageBookmarked(url) {
  try {
    const result = await chrome.storage.local.get(['bookmarkedPages']);
    const bookmarkedPages = result.bookmarkedPages || [];
    return bookmarkedPages.some(page => page.url === url);
  } catch (error) {
    console.error('Error checking bookmark status:', error);
    return false;
  }
}

/**
 * Toggle bookmark status of current page
 * @param {Object} pageData - The page data to bookmark/unbookmark
 */
async function toggleBookmark(pageData) {
  try {
    console.log('🔄 Toggling bookmark for:', pageData.title);
    const result = await chrome.storage.local.get(['bookmarkedPages']);
    const bookmarkedPages = result.bookmarkedPages || [];
    
    const existingIndex = bookmarkedPages.findIndex(page => page.url === pageData.url);
    
    if (existingIndex >= 0) {
      // Remove bookmark
      bookmarkedPages.splice(existingIndex, 1);
      await chrome.storage.local.set({ bookmarkedPages });
      console.log('📌 Bookmark removed');
      // Don't show badge here, let the caller handle it
      return false;
    } else {
      // Add bookmark
      const bookmarkItem = {
        url: pageData.url,
        title: pageData.title,
        timestamp: new Date().toISOString(),
        id: Date.now()
      };
      bookmarkedPages.unshift(bookmarkItem);
      
      // Keep only last 100 bookmarks
      if (bookmarkedPages.length > 100) {
        bookmarkedPages.splice(100);
      }
      
      await chrome.storage.local.set({ bookmarkedPages });
      console.log('📌 Bookmark added');
      // Don't show badge here, let the caller handle it
      return true;
    }
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    await showBadge('✗', '#F44336'); // Red X for error
    return false;
  }
}

// Extension installation/update handling
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Feishu Inbox extension installed');
    // Open welcome page or setup
  } else if (details.reason === 'update') {
    console.log('Feishu Inbox extension updated');
  }
});

// Context menu setup (optional)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'saveToFeishu',
    title: '保存到飞书收件箱',
    contexts: ['page', 'selection', 'link']
  });
  
  chrome.contextMenus.create({
    id: 'toggleBookmark',
    title: '收藏/取消收藏',
    contexts: ['page', 'link']
  });
  
  chrome.contextMenus.create({
    id: 'openFeishuTable',
    title: '打开多维表格',
    contexts: ['action']
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'saveToFeishu') {
    // Directly save to Feishu
    const pageData = await extractPageData(tab);
    if (pageData) {
      try {
        await loadUserSettings();
        await feishuAPI.saveRecord(pageData);
        await showBadge('✓', '#4CAF50');
      } catch (error) {
        await showBadge('✗', '#F44336');
      }
    }
  } else if (info.menuItemId === 'toggleBookmark') {
    // Toggle bookmark for current page
    const pageData = {
      title: tab.title,
      url: tab.url
    };
    await toggleBookmark(pageData);
  } else if (info.menuItemId === 'openFeishuTable') {
    // Open Feishu multi-dimensional table using saved URL
    try {
      const result = await chrome.storage.sync.get(['feishuInboxSettings']);
      const settings = result.feishuInboxSettings || {};
      
      if (settings.tableUrl) {
        chrome.tabs.create({ url: settings.tableUrl });
      } else {
        // Show an error badge if no table URL is configured
        await showBadge('?', '#ffa726');
        console.error('No table URL configured. Please check extension settings.');
      }
    } catch (error) {
      console.error('Failed to open table:', error);
      await showBadge('✗', '#F44336');
    }
  }
});

// Test screenshot capture function
async function testScreenshotCapture() {
  try {
    console.log('🔍 Testing screenshot capture...');
    
    // Get active tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    
    if (!tab) {
      throw new Error('No active tab found');
    }
    
    console.log('📋 Active tab info:', {
      id: tab.id,
      url: tab.url?.substring(0, 50) + '...',
      windowId: tab.windowId,
      status: tab.status
    });
    
    // Test screenshot capture
    console.log('📸 Attempting captureVisibleTab...');
    const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'png',
      quality: 85
    });
    
    if (!screenshotDataUrl) {
      throw new Error('captureVisibleTab returned null/undefined');
    }
    
    console.log('✅ Screenshot captured successfully!');
    console.log('📊 Screenshot stats:', {
      dataUrlLength: screenshotDataUrl.length,
      format: screenshotDataUrl.substring(0, 30),
      estimatedSize: Math.round(screenshotDataUrl.length * 0.75 / 1024) + 'KB'
    });
    
    // Test blob conversion
    const response = await fetch(screenshotDataUrl);
    const blob = await response.blob();
    
    console.log('✅ Blob conversion successful:', {
      size: blob.size,
      type: blob.type,
      sizeKB: Math.round(blob.size / 1024)
    });
    
    return { success: true, dataUrl: screenshotDataUrl, blob: blob };
    
  } catch (error) {
    console.error('❌ Screenshot test failed:', {
      error: error.message,
      stack: error.stack?.substring(0, 200)
    });
    return { success: false, error: error.message };
  }
}

// Test basic functionality
console.log('🧪 Setting up click listener...');

// Handle extension icon clicks
chrome.action.onClicked.addListener(async (tab) => {
  try {
    console.log('🖱️ Extension icon clicked for tab:', {
      id: tab.id,
      url: tab.url?.substring(0, 50) + '...',
      windowId: tab.windowId
    });
    
    // STEP 1: Test screenshot capture (we know this works)
    console.log('📸 Capturing screenshot for upload test...');
    const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'png',
      quality: 85
    });
    
    if (!screenshotDataUrl) {
      console.error('❌ Screenshot capture failed');
      await showBadge('✗', '#F44336');
      return;
    }
    
    const response = await fetch(screenshotDataUrl);
    const blob = await response.blob();
    
    console.log('✅ Screenshot ready for upload:', {
      size: Math.round(blob.size / 1024) + 'KB',
      type: blob.type
    });
    
    // STEP 2: Test Feishu API configuration
    console.log('🧪 STEP 2: Testing Feishu configuration...');
    await loadUserSettings();
    
    console.log('📋 Feishu API status:', {
      hasAppId: !!feishuAPI.appId,
      hasAppSecret: !!feishuAPI.appSecret, 
      hasAppToken: !!feishuAPI.appToken,
      hasTableId: !!feishuAPI.tableId,
      appId: feishuAPI.appId ? feishuAPI.appId.substring(0, 10) + '...' : 'MISSING',
      tableId: feishuAPI.tableId || 'MISSING'
    });
    
    if (!feishuAPI.appId || !feishuAPI.appSecret) {
      console.error('❌ Feishu configuration missing - check options page');
      await showBadge('⚠', '#ffa726');
      return;
    }
    
    // STEP 3: Test file upload
    console.log('🧪 STEP 3: Testing screenshot upload to Feishu...');
    
    try {
      const filename = `test-screenshot-${Date.now()}.png`;
      const fileToken = await feishuAPI.uploadFile(blob, filename);
      
      console.log('✅ File upload successful:', {
        fileToken: fileToken?.substring(0, 20) + '...',
        filename: filename
      });
      
      await showBadge('✓', '#4CAF50');
      
    } catch (uploadError) {
      console.error('❌ File upload failed:', {
        error: uploadError.message,
        stack: uploadError.stack?.substring(0, 300)
      });
      await showBadge('✗', '#F44336');
    }
    
    // 立即显示一个badge测试
    await showBadge('🔄', '#2196F3');
    
    // Extract page data
    const pageData = await extractPageData(tab);
    if (!pageData) {
      console.error('❌ Failed to extract page data');
      await showBadge('✗', '#F44336');
      return;
    }
    console.log('📄 Page data extracted:', pageData.title);
    
    // Test screenshot capture first - this should ALWAYS work for visible tabs
    try {
      console.log('📸 Testing screenshot capture for tab:', tab.id);
      
      // Test if we can capture screenshots
      const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: 'png',
        quality: 85
      });
      
      if (!screenshotDataUrl) {
        throw new Error('captureVisibleTab returned null - check permissions');
      }
      
      console.log('📸 Screenshot data URL length:', screenshotDataUrl.length);
      console.log('📸 Screenshot data URL start:', screenshotDataUrl.substring(0, 50));
      
      // Convert to blob for upload
      const response = await fetch(screenshotDataUrl);
      const blob = await response.blob();
      
      if (blob.size === 0) {
        throw new Error('Screenshot blob is empty');
      }
      
      // Save screenshot data for upload  
      pageData.screenshot = {
        blob: blob,
        filename: `screenshot-${Date.now()}.png`,
        dataUrl: screenshotDataUrl // Keep for debugging
      };
      
      console.log('✅ Screenshot captured and ready for upload:', {
        size: Math.round(blob.size / 1024) + 'KB',
        filename: pageData.screenshot.filename,
        blobType: blob.type,
        tabInfo: `${tab.id} in window ${tab.windowId}`
      });
      
    } catch (screenshotError) {
      console.error('❌ Screenshot capture completely failed:', {
        error: screenshotError.message,
        stack: screenshotError.stack,
        tabId: tab.id,
        windowId: tab.windowId,
        tabUrl: tab.url?.substring(0, 100) + '...'
      });
      // Continue without screenshot - content is sacred, screenshots are just decoration
    }
    
    // Show loading state
    await showBadge('...', '#2196F3'); // Blue dots for loading
    console.log('💾 Sending to multi-dimensional table...');
    
    try {
      // Load and validate settings
      await loadUserSettings();
      
      // Check if we have valid settings
      if (!feishuAPI.appId || !feishuAPI.appSecret) {
        console.error('❌ Missing Feishu API credentials');
        throw new Error('请先在扩展设置中配置飞书应用信息');
      }
      
      await feishuAPI.saveRecord(pageData);
      console.log('✅ Successfully sent to table');
      
      // Add to collection history
      await addToHistory({
        ...pageData,
        hasScreenshot: !!pageData.screenshot
      });
      
      // Show success - green checkmark
      await showBadge('✓', '#4CAF50');
    } catch (error) {
      console.error('💥 Failed to send to table:', error);
      
      // Still add to history even if send failed
      await addToHistory({
        ...pageData,
        hasScreenshot: !!pageData.screenshot,
        saveError: true
      });
      
      // Show failure - red X
      await showBadge('✗', '#F44336');
    }
  } catch (error) {
    console.error('💥 Error handling icon click:', error);
    await showBadge('✗', '#F44336');
  }
});

/**
 * Add item to collection history
 * @param {Object} data - The page data to add to history
 */
async function addToHistory(data) {
  try {
    const result = await chrome.storage.local.get(['collectionHistory']);
    const history = result.collectionHistory || [];
    
    const historyItem = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      title: data.title || 'Untitled',
      url: data.url || '',
      description: data.description || '',
      contentLength: data.content ? data.content.length : 0,
      hasScreenshot: !!data.hasScreenshot,
      saveError: !!data.saveError
    };
    
    // Add to beginning of array
    history.unshift(historyItem);
    
    // Keep only last 100 items
    if (history.length > 100) {
      history.splice(100);
    }
    
    await chrome.storage.local.set({ collectionHistory: history });
    console.log('Added item to history:', historyItem.title);
  } catch (error) {
    console.error('Failed to add to history:', error);
  }
}

/**
 * Extract page data from tab
 * @param {Object} tab - Chrome tab object
 * @returns {Object|null} Extracted page data
 */
async function extractPageData(tab) {
  try {
    console.log('🔍 Requesting data from content script...');
    
    // Content script should already be injected via manifest.json
    // No manual injection needed - this was causing the duplicate declaration error
    const pageData = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
    if (pageData && pageData.content && pageData.content.length > 100) {
      console.log('✅ Rich content extracted from content script:', {
        title: pageData.title,
        contentLength: pageData.content.length,
        quality: pageData.meta?.extractionQuality
      });
      return pageData;
    }
  } catch (error) {
    console.warn('❌ Could not get data from content script:', error.message);
  }
  
  console.log('🔄 Falling back to basic tab extraction...');
  
  // Enhanced fallback: try to get basic page content via executeScript
  let pageContent = '';
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: () => {
        // Basic content extraction without external dependencies
        const title = document.title || '';
        const description = document.querySelector('meta[name="description"]')?.content || '';
        
        // Try to get main content
        let content = '';
        const mainSelectors = [
          'main', 'article', '.main-content', '.content', '.post-content', 
          '.entry-content', '.article-content', '#content', '#main-content'
        ];
        
        let mainElement = null;
        for (const selector of mainSelectors) {
          const element = document.querySelector(selector);
          if (element && element.textContent.trim().length > 200) {
            mainElement = element;
            break;
          }
        }
        
        if (!mainElement) {
          mainElement = document.body;
        }
        
        // Extract text content and create basic markdown
        const textContent = mainElement.textContent || mainElement.innerText || '';
        const cleanText = textContent.replace(/\s+/g, ' ').trim();
        
        // Create markdown structure
        content = `# ${title}\n\n`;
        if (description) {
          content += `${description}\n\n`;
        }
        content += `**Source:** [${window.location.href}](${window.location.href})\n\n`;
        
        // Add main content in chunks
        if (cleanText.length > 0) {
          content += '## Content\n\n';
          // Split long content into paragraphs
          const words = cleanText.split(' ');
          let currentParagraph = '';
          
          for (let i = 0; i < Math.min(words.length, 1000); i++) {
            currentParagraph += words[i] + ' ';
            if (currentParagraph.length > 200 && words[i].endsWith('.')) {
              content += currentParagraph.trim() + '\n\n';
              currentParagraph = '';
            }
          }
          
          if (currentParagraph.trim()) {
            content += currentParagraph.trim() + '\n\n';
          }
        }
        
        return {
          title,
          description,
          url: window.location.href,
          content: content.trim()
        };
      }
    });
    
    if (results && results[0] && results[0].result) {
      const fallbackData = results[0].result;
      console.log('✅ Fallback content extracted:', {
        title: fallbackData.title,
        contentLength: fallbackData.content.length
      });
      return fallbackData;
    }
  } catch (fallbackError) {
    console.error('❌ Fallback extraction failed:', fallbackError);
  }
  
  // Final fallback to minimal tab info
  console.log('⚠️ Using minimal tab info as last resort');
  return {
    title: tab.title || 'Untitled Page',
    url: tab.url || '',
    description: '',
    content: `# ${tab.title || 'Untitled Page'}\n\n**URL:** [${tab.url}](${tab.url})\n\n*Content extraction was not possible for this page.*`
  };
}