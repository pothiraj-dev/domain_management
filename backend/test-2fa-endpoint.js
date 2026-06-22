const axios = require('axios');

async function test2FAEndpoint() {
  try {
    console.log('🧪 Testing 2FA Setup Endpoint...');
    
    // First, test the health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Health endpoint working:', healthResponse.data);
    
    // Test 2FA setup endpoint (this will fail without auth, but should not be 404)
    console.log('\n2. Testing 2FA setup endpoint...');
    try {
      const setupResponse = await axios.post('http://localhost:5000/api/2fa/setup', {}, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token'
        }
      });
      console.log('✅ 2FA setup endpoint working:', setupResponse.data);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ 2FA setup endpoint exists (401 Unauthorized - expected without valid token)');
      } else if (error.response && error.response.status === 404) {
        console.log('❌ 2FA setup endpoint not found (404)');
      } else {
        console.log('⚠️ 2FA setup endpoint error:', error.response?.status, error.response?.data);
      }
    }
    
    console.log('\n🎉 2FA endpoint test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

test2FAEndpoint(); 