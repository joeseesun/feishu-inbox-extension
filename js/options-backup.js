/**
 * Feishu Inbox - Options Page Controller
 * Comprehensive settings management with obsessive attention to detail
 * @author The Obsessive Designer
 */

class OptionsController {
  constructor() {
    this.settings = {
      // Connection settings
      appId: '',
      appSecret: '',
      tableUrl: '',
      appToken: '',
      tableId: '',
      
      // Preferences
      defaultCollectionType: 'smart',
      showOptionsOnClick: true,
      autoCollectDelay: 1000,
      autoCloseAfterSuccess: false,
      enableKeyboardShortcuts: true
    };
    
    this.connectionStatus = 'unknown'; // unknown, testing, connected, error
    this.currentTab = 'connection';
    
    this.init();
  }

  async init() {
    console.log('🚀 Starting options page initialization...');
    
    try {
      // Wait for DOM to be completely ready
      if (document.readyState === 'loading') {
        console.log('⏳ Waiting for DOM to be ready...');
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
      }
      console.log('✅ DOM is ready');
      
      // Load user settings first
      await this.loadSettings();
      console.log('✅ Settings loaded');
      
      // Initialize UI components with delay to ensure DOM is fully rendered
      await new Promise(resolve => setTimeout(resolve, 50));
      
      this.initializeTabs();
      console.log('✅ Tabs initialized');
      
      this.setupEventListeners();
      console.log('✅ Event listeners set up');
      
      await this.initializeFormElements();
      console.log('✅ Form elements initialized');
      
      this.updateUI();
      console.log('✅ UI updated');
      
      // Load history
      await this.loadHistory();
      console.log('✅ History loaded');
      
      console.log('🎉 Options page initialized successfully');
    } catch (error) {
      console.error('💥 Failed to initialize options page:', error);
      this.showToast('初始化失败', '页面加载时发生错误', 'error');
    }
  }

  async loadSettings() {
    try {
      console.log('🔄 Loading settings from chrome.storage.sync...');
      
      // Test both sync and local storage
      console.log('🧪 Testing chrome.storage.sync...');
      try {
        await chrome.storage.sync.set({ testKey: 'testValue' });
        const syncResult = await chrome.storage.sync.get(['testKey']);
        console.log('📝 Sync storage test result:', syncResult);
      } catch (error) {
        console.error('❌ Sync storage failed:', error);
      }

      console.log('🧪 Testing chrome.storage.local...');
      try {
        await chrome.storage.local.set({ testKey: 'testValue' });
        const localResult = await chrome.storage.local.get(['testKey']);
        console.log('📝 Local storage test result:', localResult);
      } catch (error) {
        console.error('❌ Local storage failed:', error);
      }
      
      // Try to load from both sync and local
      console.log('📦 Trying to load from sync...');
      const syncResult = await chrome.storage.sync.get(['feishuInboxSettings']);
      console.log('📦 Sync storage result:', syncResult);
      
      console.log('📦 Trying to load from local...');
      const localResult = await chrome.storage.local.get(['feishuInboxSettings']);
      console.log('📦 Local storage result:', localResult);
      
      // Use sync first, fall back to local
      const result = syncResult.feishuInboxSettings ? syncResult : localResult;
      
      if (result.feishuInboxSettings) {
        console.log('✅ Found saved settings, loading...');
        this.settings = { ...this.settings, ...result.feishuInboxSettings };
      } else {
        console.log('❌ No saved settings found in either sync or local storage');
      }
      
      // Parse table URL to extract tokens if provided
      if (this.settings.tableUrl) {
        this.parseTableUrl(this.settings.tableUrl);
      }
      
      console.log('📋 Final loaded settings:', {
        ...this.settings,
        appSecret: this.settings.appSecret ? '***' : 'empty'
      });
    } catch (error) {
      console.error('💥 Failed to load settings:', error);
      this.showToast('设置加载失败', '使用默认设置', 'error');
    }
  }

  async saveSettings() {
    try {
      console.log('💾 Starting to save settings...');
      console.log('📋 Settings to save:', {
        ...this.settings,
        appSecret: this.settings.appSecret ? '***' : 'empty'
      });
      
      // Validate required fields
      const requiredFields = ['appId', 'appSecret', 'tableUrl'];
      const missingFields = requiredFields.filter(field => !this.settings[field]);
      
      if (missingFields.length > 0) {
        console.error('❌ Missing required fields:', missingFields);
        this.showToast('保存失败', `请填写必填字段: ${missingFields.join(', ')}`, 'error');
        return false;
      }
      
      // Parse table URL before saving
      if (!this.parseTableUrl(this.settings.tableUrl)) {
        console.error('❌ Failed to parse table URL:', this.settings.tableUrl);
        this.showToast('保存失败', '多维表格URL格式不正确', 'error');
        return false;
      }
      
      console.log('📤 Saving to both sync and local storage...');
      
      // Save to both storages to ensure reliability
      try {
        await chrome.storage.sync.set({ feishuInboxSettings: this.settings });
        console.log('✅ Saved to sync storage');
      } catch (error) {
        console.error('❌ Failed to save to sync storage:', error);
      }
      
      try {
        await chrome.storage.local.set({ feishuInboxSettings: this.settings });
        console.log('✅ Saved to local storage');
      } catch (error) {
        console.error('❌ Failed to save to local storage:', error);
      }
      
      // Verify save worked
      const verifySyncResult = await chrome.storage.sync.get(['feishuInboxSettings']);
      const verifyLocalResult = await chrome.storage.local.get(['feishuInboxSettings']);
      console.log('🔍 Verification - sync:', !!verifySyncResult.feishuInboxSettings, 'local:', !!verifyLocalResult.feishuInboxSettings);
      
      this.showToast('设置已保存', '配置信息已成功保存', 'success');
      return true;
    } catch (error) {
      console.error('💥 Failed to save settings:', error);
      this.showToast('保存失败', '请检查网络连接后重试', 'error');
      return false;
    }
  }

  parseTableUrl(url) {
    try {
      // Extract app token and table ID from Feishu URL
      // Format: https://example.feishu.cn/base/{appToken}?table={tableId}&view={viewId}
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/');
      
      if (pathParts.length >= 3 && pathParts[1] === 'base') {
        this.settings.appToken = pathParts[2];
        
        const tableParam = urlObj.searchParams.get('table');
        if (tableParam) {
          this.settings.tableId = tableParam;
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Failed to parse table URL:', error);
      return false;
    }
  }

  initializeTabs() {
    const tabs = document.querySelectorAll('.nav-tab');
    const contents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.dataset.tab;
        this.switchTab(targetTab);
      });
    });
    
    // Ensure connection tab is active by default
    this.switchTab('connection');
  }

  switchTab(tabName) {
    // Update nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    
    // Update tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}-tab`);
    });
    
    this.currentTab = tabName;
    
    // Special handling for specific tabs
    if (tabName === 'history') {
      this.loadHistory();
    }
  }

  async initializeFormElements() {
    console.log('🎯 Initializing form elements with settings:', {
      ...this.settings,
      appSecret: this.settings.appSecret ? '***' : 'empty'
    });
    
    // Debug DOM state
    console.log('Document ready state:', document.readyState);
    console.log('Available inputs:', document.querySelectorAll('input').length);
    
    // Wait a bit to ensure DOM is fully ready
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Connection settings
    const appIdInput = document.getElementById('appId');
    const appSecretInput = document.getElementById('appSecret');
    const tableUrlInput = document.getElementById('tableUrl');
    
    console.log('🔍 Form inputs check:', {
      appIdInput: !!appIdInput,
      appSecretInput: !!appSecretInput,
      tableUrlInput: !!tableUrlInput
    });
    
    if (appIdInput) {
      const value = this.settings.appId || '';
      console.log('🔄 Setting appId to:', value || 'EMPTY');
      appIdInput.value = value;
      appIdInput.setAttribute('value', value);
      
      // Force trigger input events
      appIdInput.dispatchEvent(new Event('input'));
      appIdInput.dispatchEvent(new Event('change'));
      
      console.log('✅ Set appId input. Current value:', appIdInput.value);
    } else {
      console.error('❌ appId input not found');
    }
    
    if (appSecretInput) {
      const value = this.settings.appSecret || '';
      console.log('🔄 Setting appSecret to:', value ? '***' : 'EMPTY');
      appSecretInput.value = value;
      appSecretInput.setAttribute('value', value);
      
      // Force trigger input events
      appSecretInput.dispatchEvent(new Event('input'));
      appSecretInput.dispatchEvent(new Event('change'));
      
      console.log('✅ Set appSecret input. Has value:', !!appSecretInput.value);
    } else {
      console.error('❌ appSecret input not found');
    }
    
    if (tableUrlInput) {
      const value = this.settings.tableUrl || '';
      console.log('🔄 Setting tableUrl to:', value || 'EMPTY');
      tableUrlInput.value = value;
      tableUrlInput.setAttribute('value', value);
      
      // Force trigger input events
      tableUrlInput.dispatchEvent(new Event('input'));
      tableUrlInput.dispatchEvent(new Event('change'));
      
      console.log('✅ Set tableUrl input. Current value:', tableUrlInput.value);
    } else {
      console.error('❌ tableUrl input not found');
    }
    
    // Force a repaint to ensure values are visible
    document.body.style.display = 'none';
    document.body.offsetHeight; // Trigger reflow
    document.body.style.display = '';
    
    // Additional verification - check if values are actually set
    setTimeout(() => {
      console.log('🔍 Verification - checking if form values are actually displayed:');
      const appIdFinal = document.getElementById('appId');
      const appSecretFinal = document.getElementById('appSecret');
      const tableUrlFinal = document.getElementById('tableUrl');
      
      console.log('📋 Final form values:', {
        appId: appIdFinal?.value || 'NOT FOUND',
        appSecret: appSecretFinal?.value ? '***' : 'EMPTY',
        tableUrl: tableUrlFinal?.value || 'NOT FOUND'
      });
    }, 100);
    
    console.log('Form initialization complete');
    
    // Preferences
    const defaultTypeSelect = document.getElementById('defaultCollectionType');
    const showOptionsToggle = document.getElementById('showOptionsOnClick');
    const delayRange = document.getElementById('autoCollectDelay');
    const autoCloseToggle = document.getElementById('autoCloseAfterSuccess');
    const shortcutsToggle = document.getElementById('enableKeyboardShortcuts');
    
    if (defaultTypeSelect) defaultTypeSelect.value = this.settings.defaultCollectionType || 'smart';
    if (showOptionsToggle) showOptionsToggle.checked = this.settings.showOptionsOnClick !== false;
    if (delayRange) {
      delayRange.value = this.settings.autoCollectDelay || 1000;
      this.updateRangeDisplay(delayRange);
    }
    if (autoCloseToggle) autoCloseToggle.checked = this.settings.autoCloseAfterSuccess === true;
    if (shortcutsToggle) shortcutsToggle.checked = this.settings.enableKeyboardShortcuts !== false;
  }

  setupEventListeners() {
    console.log('🔧 Setting up event listeners...');
    
    // Save settings button
    const saveButton = document.getElementById('saveSettings');
    if (saveButton) {
      console.log('✅ Found save button, binding click handler');
      saveButton.addEventListener('click', this.handleSaveSettings.bind(this));
    } else {
      console.error('❌ Save button not found!');
    }
    
    // Test connection button
    const testButton = document.getElementById('testConnection');
    if (testButton) {
      console.log('✅ Found test button, binding click handler');
      testButton.addEventListener('click', this.handleTestConnection.bind(this));
      
      // Add a manual test to ensure the button actually works
      testButton.addEventListener('click', () => {
        console.log('🔥 Test button clicked - manual verification!');
      });
    } else {
      console.error('❌ Test button not found!');
    }
    
    // Form inputs
    this.setupFormInputListeners();
    
    // History controls
    const clearHistoryBtn = document.getElementById('clearHistory');
    const exportHistoryBtn = document.getElementById('exportHistory');
    const historySearchInput = document.getElementById('historySearch');
    
    if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', this.handleClearHistory.bind(this));
    if (exportHistoryBtn) exportHistoryBtn.addEventListener('click', this.handleExportHistory.bind(this));
    if (historySearchInput) {
      historySearchInput.addEventListener('input', this.handleHistorySearch.bind(this));
      historySearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.target.value = '';
          this.handleHistorySearch({ target: e.target });
        }
      });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', this.handleKeyboard.bind(this));
    
    // Debug buttons
    const fillTestDataBtn = document.getElementById('fillTestDataBtn');
    const manualSaveBtn = document.getElementById('manualSaveBtn');
    const checkStorageBtn = document.getElementById('checkStorageBtn');
    const saveTestSettingsBtn = document.getElementById('saveTestSettingsBtn');
    
    if (fillTestDataBtn) {
      fillTestDataBtn.addEventListener('click', () => {
        if (window.fillTestData) window.fillTestData();
      });
    }
    
    if (manualSaveBtn) {
      manualSaveBtn.addEventListener('click', () => {
        if (window.manualSave) window.manualSave();
      });
    }
    
    if (checkStorageBtn) {
      checkStorageBtn.addEventListener('click', () => {
        if (window.checkStorage) window.checkStorage();
      });
    }
    
    if (saveTestSettingsBtn) {
      saveTestSettingsBtn.addEventListener('click', () => {
        if (window.saveTestSettings) window.saveTestSettings();
      });
    }
  }

  setupFormInputListeners() {
    // Connection settings
    const appIdInput = document.getElementById('appId');
    const appSecretInput = document.getElementById('appSecret');
    const tableUrlInput = document.getElementById('tableUrl');
    
    if (appIdInput) {
      appIdInput.addEventListener('input', (e) => {
        this.settings.appId = e.target.value.trim();
        this.resetConnectionStatus();
      });
    }
    
    if (appSecretInput) {
      appSecretInput.addEventListener('input', (e) => {
        this.settings.appSecret = e.target.value.trim();
        this.resetConnectionStatus();
      });
    }
    
    if (tableUrlInput) {
      tableUrlInput.addEventListener('input', (e) => {
        this.settings.tableUrl = e.target.value.trim();
        // Auto-parse URL when user types
        if (this.settings.tableUrl) {
          this.parseTableUrl(this.settings.tableUrl);
        }
        this.resetConnectionStatus();
      });
    }
    
    // Preferences
    const defaultTypeSelect = document.getElementById('defaultCollectionType');
    const showOptionsToggle = document.getElementById('showOptionsOnClick');
    const delayRange = document.getElementById('autoCollectDelay');
    const autoCloseToggle = document.getElementById('autoCloseAfterSuccess');
    
    if (defaultTypeSelect) {
      defaultTypeSelect.addEventListener('change', (e) => {
        this.settings.defaultCollectionType = e.target.value;
      });
    }
    
    if (showOptionsToggle) {
      showOptionsToggle.addEventListener('change', (e) => {
        this.settings.showOptionsOnClick = e.target.checked;
      });
    }
    
    if (delayRange) {
      delayRange.addEventListener('input', (e) => {
        this.settings.autoCollectDelay = parseInt(e.target.value);
        this.updateRangeDisplay(e.target);
      });
    }
    
    if (autoCloseToggle) {
      autoCloseToggle.addEventListener('change', (e) => {
        this.settings.autoCloseAfterSuccess = e.target.checked;
      });
    }
  }

  updateRangeDisplay(rangeInput) {
    const value = parseInt(rangeInput.value);
    const display = rangeInput.parentNode.querySelector('.range-value');
    
    if (display) {
      if (value === 0) {
        display.textContent = '禁用';
      } else {
        display.textContent = `${(value / 1000).toFixed(1)}秒`;
      }
    }
  }

  readFormValues() {
    console.log('📖 Reading form values...');
    
    // Read current form values into settings
    const appIdInput = document.getElementById('appId');
    const appSecretInput = document.getElementById('appSecret');
    const tableUrlInput = document.getElementById('tableUrl');
    
    console.log('Form inputs found:', {
      appIdInput: !!appIdInput,
      appSecretInput: !!appSecretInput,
      tableUrlInput: !!tableUrlInput
    });
    
    if (appIdInput) {
      this.settings.appId = appIdInput.value.trim();
      console.log('📝 Read appId:', this.settings.appId ? '***' : 'empty');
    }
    
    if (appSecretInput) {
      this.settings.appSecret = appSecretInput.value.trim();
      console.log('📝 Read appSecret:', this.settings.appSecret ? '***' : 'empty');
    }
    
    if (tableUrlInput) {
      this.settings.tableUrl = tableUrlInput.value.trim();
      console.log('📝 Read tableUrl:', this.settings.tableUrl || 'empty');
      
      if (this.settings.tableUrl) {
        this.parseTableUrl(this.settings.tableUrl);
      }
    }
    
    console.log('📋 Final settings after reading:', {
      appId: this.settings.appId ? '***' : 'empty',
      appSecret: this.settings.appSecret ? '***' : 'empty',
      tableUrl: this.settings.tableUrl || 'empty',
      appToken: this.settings.appToken || 'empty',
      tableId: this.settings.tableId || 'empty'
    });
  }

  async handleSaveSettings() {
    // First read current form values
    this.readFormValues();
    
    this.showLoadingOverlay('正在保存设置...');
    
    try {
      const success = await this.saveSettings();
      if (success) {
        // Test connection after successful save
        await this.testConnection();
      }
    } catch (error) {
      console.error('Save settings error:', error);
      this.showToast('保存失败', '发生未知错误', 'error');
    } finally {
      this.hideLoadingOverlay();
    }
  }

  async handleTestConnection() {
    console.log('🚀 handleTestConnection called');
    
    // First read current form values
    this.readFormValues();
    console.log('📖 Form values read');
    
    // Show loading state
    this.showLoadingOverlay('正在测试连接...');
    console.log('⏳ Loading overlay shown');
    
    try {
      await this.testConnection();
    } finally {
      this.hideLoadingOverlay();
      console.log('✅ Loading overlay hidden');
    }
  }

  async testConnection() {
    console.log('🔥 testConnection called');
    
    if (!this.settings.appId || !this.settings.appSecret || !this.settings.tableUrl) {
      console.log('❌ Missing required settings:', {
        appId: !!this.settings.appId,
        appSecret: !!this.settings.appSecret,
        tableUrl: !!this.settings.tableUrl
      });
      this.showToast('测试失败', '请先填写完整的连接信息', 'warning');
      return;
    }
    
    // Parse table URL to extract tokens
    if (!this.parseTableUrl(this.settings.tableUrl)) {
      console.log('❌ Failed to parse table URL:', this.settings.tableUrl);
      this.showToast('测试失败', '多维表格URL格式不正确', 'error');
      return;
    }
    
    this.setConnectionStatus('testing');
    console.log('🔄 Set status to testing');
    
    console.log('Testing connection with settings:', {
      appId: this.settings.appId,
      appSecret: this.settings.appSecret ? '***' : 'empty',
      appToken: this.settings.appToken,
      tableId: this.settings.tableId,
      tableUrl: this.settings.tableUrl
    });
    
    try {
      console.log('📤 Sending testConnection message to background...');
      
      // Test the connection by sending a message to background script
      const result = await chrome.runtime.sendMessage({
        action: 'testConnection',
        settings: this.settings
      });
      
      console.log('📥 Connection test result:', result);
      
      if (result && result.success) {
        this.setConnectionStatus('connected');
        const fieldsInfo = result.fieldsCount ? ` (发现${result.fieldsCount}个字段)` : '';
        this.showToast('连接成功', `飞书API连接正常${fieldsInfo}`, 'success');
        console.log('✅ Connection test successful');
      } else {
        this.setConnectionStatus('error');
        this.showToast('连接失败', result?.error || '无法连接到飞书API', 'error');
        console.log('❌ Connection test failed:', result?.error);
      }
    } catch (error) {
      console.error('💥 Connection test failed with exception:', error);
      this.setConnectionStatus('error');
      this.showToast('连接失败', `测试连接时发生错误: ${error.message}`, 'error');
    }
  }

  setConnectionStatus(status) {
    this.connectionStatus = status;
    this.updateConnectionUI();
  }

  resetConnectionStatus() {
    this.setConnectionStatus('unknown');
  }

  updateConnectionUI() {
    const indicator = document.querySelector('.status-indicator');
    const statusText = document.querySelector('.status-text');
    
    if (indicator) {
      indicator.className = `status-indicator status-${this.connectionStatus}`;
    }
    
    if (statusText) {
      const statusMessages = {
        unknown: '连接状态未知',
        testing: '正在测试连接...',
        connected: '连接正常',
        error: '连接失败'
      };
      
      statusText.textContent = statusMessages[this.connectionStatus] || '连接状态未知';
    }
  }

  async loadHistory() {
    try {
      const result = await chrome.storage.local.get(['collectionHistory']);
      const history = result.collectionHistory || [];
      
      this.renderHistory(history);
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }

  renderHistory(history) {
    const historyList = document.getElementById('historyList');
    if (!historyList) return;
    
    // Update statistics
    this.updateHistoryStats(history);
    
    if (history.length === 0) {
      historyList.innerHTML = `
        <div class="history-empty">
          <div class="empty-icon">📚</div>
          <h3>还没有收集任何内容</h3>
          <p>使用扩展收集网页后，历史记录会显示在这里</p>
          <div class="quick-actions">
            <button class="btn btn-primary" onclick="window.close()">开始收集</button>
            <button class="btn btn-outline" onclick="optionsController.openFeishuTable()">查看飞书表格</button>
          </div>
        </div>
      `;
      return;
    }
    
    const historyHTML = history.map(item => `
      <div class="history-item ${item.saveError ? 'save-error' : ''}">
        <div class="history-icon">
          ${item.saveError ? '⚠️' : (item.hasScreenshot ? '📸' : '📄')}
        </div>
        <div class="history-content">
          <div class="history-title">${this.escapeHtml(item.title || 'Untitled')}</div>
          <div class="history-meta">
            <span>${this.formatDate(item.timestamp)}</span>
            <span>${this.formatContentLength(item.contentLength)}</span>
            <span>${this.getDomainFromUrl(item.url)}</span>
            ${item.saveError ? '<span class="error-badge">保存失败</span>' : '<span class="success-badge">已保存</span>'}
          </div>
        </div>
        <div class="history-actions">
          <button class="history-action" onclick="window.open('${item.url}', '_blank')" title="打开链接">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M18 13V19C18 20.1046 17.1046 21 16 21H5C3.89543 21 3 20.1046 3 19V8C3 6.89543 3.89543 6 5 6H11" stroke="currentColor" stroke-width="2"/>
              <path d="M15 3H21V9" stroke="currentColor" stroke-width="2"/>
              <path d="M10 14L21 3" stroke="currentColor" stroke-width="2"/>
            </svg>
          </button>
          <button class="history-action" onclick="optionsController.deleteHistoryItem('${item.id}')" title="删除">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <polyline points="3,6 5,6 21,6" stroke="currentColor" stroke-width="2"/>
              <path d="M19,6V20C19,21 18,22 17,22H7C6,22 5,21 5,20V6M8,6V4C8,3 9,2 10,2H14C15,2 16,3 16,4V6" stroke="currentColor" stroke-width="2"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
    
    historyList.innerHTML = historyHTML;
  }

  updateHistoryStats(history) {
    const totalCollectionsEl = document.getElementById('totalCollections');
    const thisWeekCollectionsEl = document.getElementById('thisWeekCollections');
    const totalWordsEl = document.getElementById('totalWords');
    const topDomainEl = document.getElementById('topDomain');

    if (!totalCollectionsEl) return;

    // Total collections
    totalCollectionsEl.textContent = history.length.toLocaleString();

    // This week collections
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const thisWeekItems = history.filter(item => 
      item.timestamp && new Date(item.timestamp).getTime() > oneWeekAgo
    );
    thisWeekCollectionsEl.textContent = thisWeekItems.length.toLocaleString();

    // Total words (estimated from content length)
    const totalWords = history.reduce((sum, item) => {
      const wordCount = Math.floor((item.contentLength || 0) / 5); // Rough estimate: 5 chars per word
      return sum + wordCount;
    }, 0);
    totalWordsEl.textContent = totalWords.toLocaleString();

    // Top domain
    const domainCounts = {};
    history.forEach(item => {
      const domain = this.getDomainFromUrl(item.url);
      domainCounts[domain] = (domainCounts[domain] || 0) + 1;
    });

    const topDomain = Object.entries(domainCounts)
      .sort(([,a], [,b]) => b - a)[0];
    
    topDomainEl.textContent = topDomain ? topDomain[0] : '-';
  }

  async handleHistorySearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    
    try {
      const result = await chrome.storage.local.get(['collectionHistory']);
      const allHistory = result.collectionHistory || [];
      
      let filteredHistory = allHistory;
      
      if (searchTerm) {
        filteredHistory = allHistory.filter(item => {
          const title = (item.title || '').toLowerCase();
          const url = (item.url || '').toLowerCase();
          const domain = this.getDomainFromUrl(item.url).toLowerCase();
          
          return title.includes(searchTerm) || 
                 url.includes(searchTerm) || 
                 domain.includes(searchTerm);
        });
      }
      
      this.renderHistory(filteredHistory);
      
      // Show search results indicator
      const historyList = document.getElementById('historyList');
      if (historyList && searchTerm && filteredHistory.length === 0) {
        historyList.innerHTML = `
          <div class="history-empty">
            <div class="empty-icon">🔍</div>
            <h3>没有找到匹配的记录</h3>
            <p>尝试使用不同的关键词搜索</p>
            <button class="btn btn-outline" onclick="document.getElementById('historySearch').value = ''; optionsController.handleHistorySearch({target: document.getElementById('historySearch')})">
              清除搜索
            </button>
          </div>
        `;
      }
      
    } catch (error) {
      console.error('Failed to search history:', error);
    }
  }

  async deleteHistoryItem(itemId) {
    try {
      const result = await chrome.storage.local.get(['collectionHistory']);
      const history = result.collectionHistory || [];
      
      const filteredHistory = history.filter(item => item.id !== parseInt(itemId));
      
      await chrome.storage.local.set({ collectionHistory: filteredHistory });
      this.loadHistory();
      
      this.showToast('删除成功', '历史记录项已删除', 'success');
    } catch (error) {
      console.error('Failed to delete history item:', error);
      this.showToast('删除失败', '请重试', 'error');
    }
  }

  async handleClearHistory() {
    const confirmed = confirm('确定要清空所有历史记录吗？此操作不可撤销。');
    if (!confirmed) return;
    
    try {
      await chrome.storage.local.set({ collectionHistory: [] });
      this.loadHistory();
      this.showToast('清空成功', '所有历史记录已清空', 'success');
    } catch (error) {
      console.error('Failed to clear history:', error);
      this.showToast('清空失败', '请重试', 'error');
    }
  }

  async handleExportHistory() {
    try {
      const result = await chrome.storage.local.get(['collectionHistory']);
      const history = result.collectionHistory || [];
      
      if (history.length === 0) {
        this.showToast('导出失败', '没有可导出的历史记录', 'warning');
        return;
      }
      
      const exportData = {
        exportDate: new Date().toISOString(),
        totalItems: history.length,
        items: history
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `feishu-inbox-history-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      URL.revokeObjectURL(url);
      
      this.showToast('导出成功', '历史记录已导出到文件', 'success');
    } catch (error) {
      console.error('Failed to export history:', error);
      this.showToast('导出失败', '请重试', 'error');
    }
  }

  handleKeyboard(event) {
    if (event.metaKey || event.ctrlKey) {
      switch (event.key) {
        case 's':
          event.preventDefault();
          this.handleSaveSettings();
          break;
        case 't':
          if (this.currentTab === 'connection') {
            event.preventDefault();
            this.handleTestConnection();
          }
          break;
      }
    }
    
    // Tab navigation with numbers
    if (event.altKey) {
      const tabMap = {
        '1': 'connection',
        '2': 'history',
        '3': 'about'
      };
      
      if (tabMap[event.key]) {
        event.preventDefault();
        this.switchTab(tabMap[event.key]);
      }
    }
  }

  updateUI() {
    this.updateConnectionUI();
  }

  // Utility methods
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    if (diff < 2592000000) return `${Math.floor(diff / 86400000)}天前`;
    
    return date.toLocaleDateString('zh-CN');
  }

  formatContentLength(length) {
    if (length < 1000) return `${length}字符`;
    if (length < 100000) return `${(length / 1000).toFixed(1)}K字符`;
    return `${(length / 100000).toFixed(1)}M字符`;
  }

  getDomainFromUrl(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return 'Unknown';
    }
  }

  // Toast notification system
  showToast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-title">${this.escapeHtml(title)}</div>
      <div class="toast-message">${this.escapeHtml(message)}</div>
    `;
    
    container.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'slideOutRight 0.3s ease forwards';
        setTimeout(() => {
          if (toast.parentNode) {
            container.removeChild(toast);
          }
        }, 300);
      }
    }, 5000);
    
    // Manual close on click
    toast.addEventListener('click', () => {
      if (toast.parentNode) {
        toast.style.animation = 'slideOutRight 0.3s ease forwards';
        setTimeout(() => {
          if (toast.parentNode) {
            container.removeChild(toast);
          }
        }, 300);
      }
    });
  }

  showLoadingOverlay(message = '正在处理...') {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      overlay.querySelector('p').textContent = message;
      overlay.classList.add('visible');
    }
  }

  hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      overlay.classList.remove('visible');
    }
  }

  openFeishuTable() {
    if (this.settings.tableUrl) {
      window.open(this.settings.tableUrl, '_blank');
    } else {
      this.showToast('无法打开', '请先配置多维表格URL', 'warning');
      this.switchTab('connection');
    }
  }
}

// Additional toast animation CSS
const toastAnimationCSS = `
@keyframes slideOutRight {
  to {
    transform: translateX(100%);
    opacity: 0;
  }
}
`;

// Add the CSS to the document
const style = document.createElement('style');
style.textContent = toastAnimationCSS;
document.head.appendChild(style);

// Global instance for access from HTML onclick handlers
let optionsController;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.optionsController = new OptionsController();
});

// Debug helper function - fill form with test data
window.fillTestData = () => {
  const appIdInput = document.getElementById('appId');
  const appSecretInput = document.getElementById('appSecret');
  const tableUrlInput = document.getElementById('tableUrl');
  
  if (appIdInput) appIdInput.value = 'cli_test123456789';
  if (appSecretInput) appSecretInput.value = 'test_secret_123456789';
  if (tableUrlInput) tableUrlInput.value = 'https://test.feishu.cn/base/TestBase123?table=TestTable456';
  
  console.log('✅ Test data filled in form');
};

// Debug helper - manually save test settings
window.saveTestSettings = async () => {
  const testSettings = {
    appId: 'cli_test123456789',
    appSecret: 'test_secret_123456789',
    tableUrl: 'https://test.feishu.cn/base/TestBase123?table=TestTable456',
    appToken: 'TestBase123',
    tableId: 'TestTable456'
  };
  
  console.log('💾 Saving test settings:', testSettings);
  
  // Save to both storages
  await chrome.storage.sync.set({ feishuInboxSettings: testSettings });
  await chrome.storage.local.set({ feishuInboxSettings: testSettings });
  console.log('✅ Test settings saved to both storages');
  
  // Verify it was saved
  const verifySync = await chrome.storage.sync.get(['feishuInboxSettings']);
  const verifyLocal = await chrome.storage.local.get(['feishuInboxSettings']);
  console.log('🔍 Verification sync:', verifySync);
  console.log('🔍 Verification local:', verifyLocal);
  
  // Reload the page to test
  location.reload();
};

// Debug helper - manually trigger save from current form
window.manualSave = async () => {
  console.log('🔥 Manual save triggered');
  
  if (window.optionsController) {
    console.log('✅ Options controller found');
    try {
      await window.optionsController.handleSaveSettings();
      console.log('✅ Save completed');
    } catch (error) {
      console.error('❌ Save failed:', error);
    }
  } else {
    console.error('❌ Options controller not found!');
  }
};

// Debug helper - check storage contents
window.checkStorage = async () => {
  console.log('🔍 Checking all storage contents...');
  
  const syncAll = await chrome.storage.sync.get();
  console.log('📦 All sync storage contents:', syncAll);
  
  const localAll = await chrome.storage.local.get();
  console.log('📦 All local storage contents:', localAll);
  
  const syncSettings = await chrome.storage.sync.get(['feishuInboxSettings']);
  console.log('⚙️ Sync settings specifically:', syncSettings);
  
  const localSettings = await chrome.storage.local.get(['feishuInboxSettings']);
  console.log('⚙️ Local settings specifically:', localSettings);
};

// Handle any unhandled errors
window.addEventListener('error', (event) => {
  console.error('Options page error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});