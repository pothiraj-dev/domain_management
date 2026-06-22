const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function simpleTest() {
  try {
    console.log('🧪 Simple API Test\n');

    // Test 1: Check if server is responding
    console.log('1. Testing server health...');
    try {
      const healthResponse = await axios.get(`${BASE_URL}/health`);
      console.log('✅ Server is responding:', healthResponse.data);
    } catch (error) {
      console.log('❌ Server health check failed:', error.message);
      return;
    }

    // Test 2: Try login
    console.log('\n2. Testing login...');
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      console.log('✅ Login response received');
      console.log('Response keys:', Object.keys(loginResponse.data));
      console.log('Requires 2FA setup:', loginResponse.data.requiresTwoFactorSetup);
      console.log('Requires 2FA:', loginResponse.data.requiresTwoFactor);
      console.log('Has token:', !!loginResponse.data.token);
      console.log('Has provisional token:', !!loginResponse.data.provisionalToken);
    } catch (error) {
      console.log('❌ Login failed:');
      console.log('Status:', error.response?.status);
      console.log('Message:', error.response?.data?.message || error.message);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

simpleTest(); 