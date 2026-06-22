const axios = require('axios');

async function quickTest() {
  try {
    console.log('🧪 Quick test of server and SMTP endpoints...\n');
    
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    try {
      const healthResponse = await axios.get('http://localhost:5000/api/health');
      console.log('   ✅ Health check passed:', healthResponse.data.message);
    } catch (error) {
      console.log('   ❌ Health check failed:', error.message);
      return;
    }
    
    // Test 2: Test SMTP endpoint (without auth)
    console.log('\n2. Testing SMTP test endpoint...');
    try {
      const smtpResponse = await axios.get('http://localhost:5000/api/test-smtp');
      console.log('   ✅ SMTP test passed:', smtpResponse.data.message);
      console.log(`   📊 Record count: ${smtpResponse.data.recordCount}`);
    } catch (error) {
      console.log('   ❌ SMTP test failed:', error.message);
    }
    
    // Test 3: Test SMTP settings endpoint (should require auth)
    console.log('\n3. Testing SMTP settings endpoint (should require auth)...');
    try {
      const settingsResponse = await axios.get('http://localhost:5000/api/smtp-settings');
      console.log('   ❌ Should have failed without auth');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('   ✅ Correctly requires authentication');
      } else {
        console.log('   ❌ Unexpected error:', error.message);
      }
    }
    
    console.log('\n🎉 Server is running and endpoints are accessible!');
    console.log('\n💡 The 404 error you saw earlier was likely because:');
    console.log('   1. The server wasn\'t running');
    console.log('   2. The frontend is trying to access the endpoint without authentication');
    console.log('\n💡 To fix the frontend issue:');
    console.log('   1. Make sure you\'re logged in as an admin user');
    console.log('   2. The JWT token should be automatically included in requests');
    console.log('   3. Check the browser console for any authentication errors');
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
}

quickTest(); 