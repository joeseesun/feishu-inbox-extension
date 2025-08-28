/**
 * Emergency Tab Fix for Options Page
 * This script ensures tab functionality works regardless of other issues
 */

console.log('🔧 Emergency Tab Fix Loading...');

function initEmergencyTabFix() {
  console.log('🚀 Initializing Emergency Tab Fix...');
  
  // Wait for DOM to be ready
  function waitForDOM() {
    return new Promise(resolve => {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', resolve);
      } else {
        resolve();
      }
    });
  }
  
  // Main tab switching function
  function switchTab(targetTab) {
    console.log(`Switching to tab: ${targetTab}`);
    
    // Update navigation tabs
    const navTabs = document.querySelectorAll('.nav-tab');
    navTabs.forEach(tab => {
      const isActive = tab.getAttribute('data-tab') === targetTab;
      if (isActive) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
    
    // Update tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
      const isActive = content.id === `${targetTab}-tab`;
      if (isActive) {
        content.classList.add('active');
        content.style.display = 'block';
      } else {
        content.classList.remove('active');
        content.style.display = 'none';
      }
    });
    
    console.log(`✅ Tab switched to: ${targetTab}`);
  }
  
  // Setup click listeners
  async function setupTabListeners() {
    await waitForDOM();
    
    console.log('Setting up tab click listeners...');
    
    const navTabs = document.querySelectorAll('.nav-tab');
    console.log(`Found ${navTabs.length} navigation tabs`);
    
    navTabs.forEach((tab, index) => {
      const tabName = tab.getAttribute('data-tab');
      console.log(`Setting up listener for tab: ${tabName}`);
      
      // Remove existing listeners to avoid duplicates
      tab.removeEventListener('click', handleTabClick);
      
      // Add new listener
      tab.addEventListener('click', handleTabClick);
    });
    
    // Default to connection tab if none is active
    const activeTab = document.querySelector('.nav-tab.active');
    if (!activeTab) {
      console.log('No active tab found, defaulting to connection');
      switchTab('connection');
    }
  }
  
  // Tab click handler
  function handleTabClick(event) {
    event.preventDefault();
    event.stopPropagation();
    
    const targetTab = event.currentTarget.getAttribute('data-tab');
    console.log(`Tab clicked: ${targetTab}`);
    
    switchTab(targetTab);
  }
  
  // Initialize everything
  setupTabListeners();
  
  // Make functions globally available for debugging
  window.emergencyTabFix = {
    switchTab,
    setupTabListeners
  };
  
  console.log('✅ Emergency Tab Fix Initialized!');
  console.log('Available functions: window.emergencyTabFix.switchTab("tabname")');
}

// Run the fix
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEmergencyTabFix);
} else {
  // Add a small delay to ensure other scripts have loaded
  setTimeout(initEmergencyTabFix, 100);
}