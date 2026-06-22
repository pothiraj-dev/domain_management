const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testLogin() {
  try {
    console.log('🧪 Testing Login Directly\n');

    // Test login
    console.log('1. Testing login...');
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      console.log('✅ Login successful!');
      console.log('Response data:', loginResponse.data);
      
      if (loginResponse.data.token) {
        console.log('✅ Got regular token');
        return loginResponse.data.token;
      } else if (loginResponse.data.provisionalToken) {
        console.log('✅ Got provisional token');
        return loginResponse.data.provisionalToken;
      } else {
        console.log('❌ No token received');
        return null;
      }
    } catch (error) {
      console.log('❌ Login failed:');
      console.log('Status:', error.response?.status);
      console.log('Status Text:', error.response?.statusText);
      console.log('Data:', error.response?.data);
      console.log('Message:', error.message);
      return null;
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return null;
  }
}

testLogin(); 