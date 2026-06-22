const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testServerConnection() {
  try {
    console.log('🔍 Testing Server Connection\n');

    // Test 1: Basic connection
    console.log('1. Testing basic connection...');
    try {
      const response = await axios.get(`${BASE_URL}/auth`, { timeout: 5000 });
      console.log('✅ Server is responding');
      console.log('Status:', response.status);
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.log('❌ Server is not running (Connection refused)');
        console.log('Please start the server with: node server.js');
        return;
      } else if (error.code === 'ENOTFOUND') {
        console.log('❌ Cannot resolve localhost');
        return;
      } else if (error.code === 'ETIMEDOUT') {
        console.log('❌ Server connection timed out');
        return;
      } else {
        console.log('✅ Server is running (got response)');
        console.log('Status:', error.response?.status);
      }
    }

    // Test 2: Try to access a specific endpoint
    console.log('\n2. Testing auth endpoint...');
    try {
      const response = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      }, { timeout: 5000 });
      
      console.log('✅ Auth endpoint is working');
      console.log('Response:', response.data);
    } catch (error) {
      console.log('❌ Auth endpoint error:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testServerConnection(); 