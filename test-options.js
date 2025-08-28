/**
 * Quick test script for options page functionality
 * Run this in the browser console on the options page
 */

console.log('🔧 Starting Options Page Test Suite...');

// Test 1: Check if CSS variables are loaded
function testCSSVariables() {
  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--color-primary').trim();
  const fontFamily = styles.getPropertyValue('--font-family').trim();
  
  console.log('✅ CSS Variables Test:');
  console.log('  - Primary Color:', primary);
  console.log('  - Font Family:', fontFamily);
  
  return primary && fontFamily;
}

// Test 2: Check if form elements exist and are styled
function testFormElements() {
  const elements = {
    appId: document.getElementById('appId'),
    appSecret: document.getElementById('appSecret'),
    tableUrl: document.getElementById('tableUrl'),
    testBtn: document.getElementById('testConnection'),
    saveBtn: document.getElementById('saveSettings')
  };
  
  console.log('✅ Form Elements Test:');
  Object.entries(elements).forEach(([name, element]) => {
    const exists = !!element;
    const styled = exists ? getComputedStyle(element).padding !== '0px' : false;
    console.log(`  - ${name}: ${exists ? '✅' : '❌'} exists, ${styled ? '✅' : '❌'} styled`);
  });
  
  return Object.values(elements).every(el => !!el);
}

// Test 3: Check if values are populated
function testFormValues() {
  const values = {
    appId: document.getElementById('appId')?.value,
    appSecret: document.getElementById('appSecret')?.value,
    tableUrl: document.getElementById('tableUrl')?.value
  };
  
  console.log('✅ Form Values Test:');
  Object.entries(values).forEach(([name, value]) => {
    const hasValue = !!value;
    console.log(`  - ${name}: ${hasValue ? '✅' : '❌'} ${hasValue ? `"${name === 'appSecret' ? '***' : value}"` : 'empty'}`);
  });
  
  return Object.values(values).every(val => !!val);
}

// Test 4: Test connection functionality
async function testConnection() {
  console.log('✅ Connection Test:');
  
  const appId = document.getElementById('appId').value.trim();
  const appSecret = document.getElementById('appSecret').value.trim();
  const tableUrl = document.getElementById('tableUrl').value.trim();
  
  if (!appId || !appSecret || !tableUrl) {
    console.log('❌ Missing required fields for connection test');
    return false;
  }
  
  try {
    const urlObj = new URL(tableUrl);
    const pathParts = urlObj.pathname.split('/');
    const appToken = pathParts[2];
    const tableId = urlObj.searchParams.get('table');
    
    if (!appToken || !tableId) {
      console.log('❌ Invalid table URL format');
      return false;
    }
    
    console.log('  - Parsed URL successfully');
    console.log(`  - App Token: ${appToken}`);
    console.log(`  - Table ID: ${tableId}`);
    
    const result = await chrome.runtime.sendMessage({
      action: 'testConnection',
      settings: { appId, appSecret, appToken, tableId, tableUrl }
    });
    
    if (result && result.success) {
      console.log(`✅ Connection successful! Found ${result.fieldsCount} fields`);
      return true;
    } else {
      console.log(`❌ Connection failed: ${result.error}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Connection error: ${error.message}`);
    return false;
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Running Complete Test Suite...');
  console.log('================================');
  
  const results = {
    css: testCSSVariables(),
    elements: testFormElements(),
    values: testFormValues(),
    connection: await testConnection()
  };
  
  console.log('================================');
  console.log('📊 Test Results Summary:');
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`  ${test.toUpperCase()}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  });
  
  const allPassed = Object.values(results).every(r => r);
  console.log(`\n🎯 Overall Status: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
  
  return results;
}

// Make functions available globally for manual testing
window.testOptionsPage = {
  runAllTests,
  testCSSVariables,
  testFormElements,
  testFormValues,
  testConnection
};

// Auto-run tests if this script is executed directly
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(runAllTests, 1000);
  });
} else {
  setTimeout(runAllTests, 1000);
}

console.log('💡 Manual testing available via: window.testOptionsPage');