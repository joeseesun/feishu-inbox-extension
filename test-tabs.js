/**
 * Tab functionality test script
 * Run this in the browser console on the options page to debug tab issues
 */

console.log('🧪 Testing Tab Functionality...');

// Test 1: Check if tabs exist
function testTabElements() {
  const navTabs = document.querySelectorAll('.nav-tab');
  const tabContents = document.querySelectorAll('.tab-content');
  
  console.log('✅ Tab Elements Test:');
  console.log(`  - Nav tabs found: ${navTabs.length}`);
  console.log(`  - Tab contents found: ${tabContents.length}`);
  
  navTabs.forEach((tab, index) => {
    const dataTab = tab.getAttribute('data-tab');
    const isActive = tab.classList.contains('active');
    console.log(`  - Tab ${index + 1}: data-tab="${dataTab}", active=${isActive}`);
  });
  
  tabContents.forEach((content, index) => {
    const id = content.id;
    const isActive = content.classList.contains('active');
    console.log(`  - Content ${index + 1}: id="${id}", active=${isActive}`);
  });
  
  return { navTabs: navTabs.length, tabContents: tabContents.length };
}

// Test 2: Test click functionality
function testTabClicks() {
  console.log('✅ Tab Click Test:');
  const navTabs = document.querySelectorAll('.nav-tab');
  
  navTabs.forEach((tab, index) => {
    const dataTab = tab.getAttribute('data-tab');
    const hasClickListener = tab.onclick !== null;
    console.log(`  - Tab "${dataTab}": has click listener=${hasClickListener}`);
    
    // Check for event listeners (this is harder to detect)
    console.log(`  - Tab "${dataTab}": attempting click test...`);
    try {
      tab.click();
      console.log(`    ✅ Click on "${dataTab}" executed without error`);
    } catch (error) {
      console.log(`    ❌ Click on "${dataTab}" failed:`, error.message);
    }
  });
}

// Test 3: Check CSS classes
function testCSSClasses() {
  console.log('✅ CSS Classes Test:');
  const styles = getComputedStyle(document.documentElement);
  
  // Check if tab styles are loaded
  const tabStyles = ['.nav-tab', '.tab-content', '.active'];
  tabStyles.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    console.log(`  - "${selector}": ${elements.length} elements found`);
  });
  
  // Check active tab visibility
  const activeContent = document.querySelector('.tab-content.active');
  if (activeContent) {
    const display = getComputedStyle(activeContent).display;
    const visibility = getComputedStyle(activeContent).visibility;
    console.log(`  - Active content display: ${display}, visibility: ${visibility}`);
  }
}

// Test 4: Manual tab switch function
function testManualSwitch(tabName) {
  console.log(`✅ Manual Switch Test for "${tabName}":`);
  
  // Simulate switchTab function
  const navTabs = document.querySelectorAll('.nav-tab');
  const tabContents = document.querySelectorAll('.tab-content');
  
  let foundTab = false;
  let foundContent = false;
  
  // Update nav tabs
  navTabs.forEach(tab => {
    const isTarget = tab.dataset.tab === tabName;
    if (isTarget) foundTab = true;
    
    tab.classList.toggle('active', isTarget);
    console.log(`  - Nav tab "${tab.dataset.tab}": ${isTarget ? 'activated' : 'deactivated'}`);
  });
  
  // Update tab contents
  tabContents.forEach(content => {
    const isTarget = content.id === `${tabName}-tab`;
    if (isTarget) foundContent = true;
    
    content.classList.toggle('active', isTarget);
    console.log(`  - Content "${content.id}": ${isTarget ? 'activated' : 'deactivated'}`);
  });
  
  console.log(`  - Result: tab found=${foundTab}, content found=${foundContent}`);
  return foundTab && foundContent;
}

// Run all tests
function runAllTabTests() {
  console.log('🚀 Running Tab Test Suite...');
  console.log('================================');
  
  const results = {
    elements: testTabElements(),
    css: testCSSClasses(),
    clicks: testTabClicks()
  };
  
  console.log('================================');
  console.log('🎯 Manual Testing Available:');
  console.log('  - testManualSwitch("connection")');
  console.log('  - testManualSwitch("history")');
  console.log('  - testManualSwitch("about")');
  
  return results;
}

// Make functions available globally
window.testTabs = {
  runAllTabTests,
  testTabElements,
  testTabClicks,
  testCSSClasses,
  testManualSwitch
};

// Auto-run if script is executed
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(runAllTabTests, 500);
  });
} else {
  setTimeout(runAllTabTests, 500);
}

console.log('💡 Tab testing available via: window.testTabs');