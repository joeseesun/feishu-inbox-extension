// 简化版本的options.js，专注于解决存储问题

class OptionsController {
  constructor() {
    this.settings = {
      appId: '',
      appSecret: '',
      tableUrl: '',
      appToken: '',
      tableId: ''
    };
    
    this.init();
  }

  async init() {
    console.log('🚀 初始化选项页面...');
    
    // 等待DOM准备
    if (document.readyState === 'loading') {
      await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
    }
    
    // 加载设置
    await this.loadSettings();
    
    // 设置事件监听器
    this.setupEventListeners();
    
    // 填充表单
    this.populateForm();
    
    console.log('✅ 初始化完成');
  }

  async loadSettings() {
    try {
      console.log('📥 加载设置...');
      const result = await chrome.storage.local.get(['feishuInboxSettings']);
      
      if (result.feishuInboxSettings) {
        this.settings = { ...this.settings, ...result.feishuInboxSettings };
        console.log('✅ 设置加载成功:', {
          appId: this.settings.appId ? '***' : 'empty',
          appSecret: this.settings.appSecret ? '***' : 'empty', 
          tableUrl: this.settings.tableUrl || 'empty'
        });
      } else {
        console.log('ℹ️ 没有找到保存的设置');
      }
    } catch (error) {
      console.error('❌ 加载设置失败:', error);
    }
  }

  async saveSettings() {
    try {
      console.log('💾 保存设置...');
      
      // 读取表单值
      const appId = document.getElementById('appId').value.trim();
      const appSecret = document.getElementById('appSecret').value.trim();
      const tableUrl = document.getElementById('tableUrl').value.trim();
      
      if (!appId || !appSecret || !tableUrl) {
        alert('请填写所有必填字段');
        return false;
      }
      
      // 解析表格URL
      this.parseTableUrl(tableUrl);
      
      this.settings = {
        appId: appId,
        appSecret: appSecret,
        tableUrl: tableUrl,
        appToken: this.settings.appToken,
        tableId: this.settings.tableId
      };
      
      // 保存到local storage
      await chrome.storage.local.set({ feishuInboxSettings: this.settings });
      
      // 验证保存
      const verify = await chrome.storage.local.get(['feishuInboxSettings']);
      if (verify.feishuInboxSettings) {
        console.log('✅ 设置保存成功');
        alert('设置保存成功！');
        return true;
      } else {
        throw new Error('验证失败');
      }
      
    } catch (error) {
      console.error('❌ 保存设置失败:', error);
      alert('保存失败: ' + error.message);
      return false;
    }
  }

  parseTableUrl(url) {
    try {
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
      console.error('URL解析失败:', error);
      return false;
    }
  }

  populateForm() {
    console.log('📝 填充表单...');
    
    const appIdInput = document.getElementById('appId');
    const appSecretInput = document.getElementById('appSecret');
    const tableUrlInput = document.getElementById('tableUrl');
    
    if (appIdInput) {
      appIdInput.value = this.settings.appId || '';
      console.log('设置appId:', appIdInput.value);
    }
    
    if (appSecretInput) {
      appSecretInput.value = this.settings.appSecret || '';
      console.log('设置appSecret:', appSecretInput.value ? '***' : 'empty');
    }
    
    if (tableUrlInput) {
      tableUrlInput.value = this.settings.tableUrl || '';
      console.log('设置tableUrl:', tableUrlInput.value);
    }
  }

  setupEventListeners() {
    console.log('🔧 设置事件监听器...');
    
    const saveButton = document.getElementById('saveSettings');
    if (saveButton) {
      saveButton.onclick = () => this.saveSettings();
      console.log('✅ 保存按钮绑定完成');
    }
    
    const testButton = document.getElementById('testConnection');
    if (testButton) {
      testButton.onclick = () => this.testConnection();
      console.log('✅ 测试按钮绑定完成');
    }

  }

  async testConnection() {
    console.log('🔄 测试连接...');
    
    // 先读取最新的表单值
    const appId = document.getElementById('appId').value.trim();
    const appSecret = document.getElementById('appSecret').value.trim();
    const tableUrl = document.getElementById('tableUrl').value.trim();
    
    if (!appId || !appSecret || !tableUrl) {
      alert('请先填写所有配置信息');
      return;
    }
    
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'testConnection',
        settings: { appId, appSecret, tableUrl }
      });
      
      if (response.success) {
        alert('连接测试成功！');
      } else {
        alert('连接测试失败: ' + response.error);
      }
    } catch (error) {
      alert('测试失败: ' + error.message);
    }
  }

}

// 全局变量
window.optionsController = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  window.optionsController = new OptionsController();
});