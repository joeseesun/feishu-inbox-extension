/**
 * Add test history data for demonstration
 * Run this in the browser console on the options page
 */

async function addTestHistoryData() {
  console.log('📝 Adding test history data...');
  
  const testHistoryItems = [
    {
      id: Date.now() + Math.random(),
      title: 'Chrome Extension Development Guide',
      url: 'https://developer.chrome.com/docs/extensions/mv3/getstarted/',
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 4580,
      hasScreenshot: true
    },
    {
      id: Date.now() + Math.random() + 1,
      title: 'Feishu Open Platform API Documentation',
      url: 'https://open.feishu.cn/document/server-docs/docs',
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 3200,
      hasScreenshot: false
    },
    {
      id: Date.now() + Math.random() + 2,
      title: 'JavaScript Async/Await Best Practices',
      url: 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Asynchronous/Promises',
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 2890,
      hasScreenshot: true
    },
    {
      id: Date.now() + Math.random() + 3,
      title: 'CSS Grid Layout Complete Guide',
      url: 'https://css-tricks.com/snippets/css/complete-guide-grid/',
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 5460,
      hasScreenshot: true
    },
    {
      id: Date.now() + Math.random() + 4,
      title: 'Node.js Best Practices',
      url: 'https://github.com/goldbergyoni/nodebestpractices',
      timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 7820,
      hasScreenshot: false
    },
    {
      id: Date.now() + Math.random() + 5,
      title: 'Design System Principles',
      url: 'https://www.designsystems.com/design-system-principles/',
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      contentLength: 3540,
      hasScreenshot: true
    }
  ];
  
  try {
    // Get existing history
    const result = await chrome.storage.local.get(['collectionHistory']);
    const existingHistory = result.collectionHistory || [];
    
    // Combine with test data (avoid duplicates by URL)
    const existingUrls = new Set(existingHistory.map(item => item.url));
    const newItems = testHistoryItems.filter(item => !existingUrls.has(item.url));
    
    const combinedHistory = [...existingHistory, ...newItems];
    
    // Save to storage
    await chrome.storage.local.set({ collectionHistory: combinedHistory });
    
    console.log(`✅ Added ${newItems.length} test history items`);
    console.log(`📊 Total history items: ${combinedHistory.length}`);
    
    // Refresh the history display if we're on the options page
    if (window.optionsController) {
      await window.optionsController.loadHistory();
    }
    
    return combinedHistory;
  } catch (error) {
    console.error('❌ Failed to add test history data:', error);
    throw error;
  }
}

// Make function available globally
window.addTestHistoryData = addTestHistoryData;

// Auto-run if this script is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(addTestHistoryData, 1000);
  });
} else {
  setTimeout(addTestHistoryData, 100);
}

console.log('💡 Test data function available: window.addTestHistoryData()');