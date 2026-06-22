const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testLoginFlow() {
  try {
    console.log('Testing complete login flow...');
    
    // Step 1: Login
    console.log('\n1. Attempting login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('Login response status:', loginResponse.status);
    console.log('Login response data:', loginResponse.data);
    
    if (loginResponse.data.requiresTwoFactor) {
      console.log('\n2. 2FA required, testing 2FA verification...');
      
      // For testing, we'll use a dummy 2FA code
      const twoFactorResponse = await axios.post(`${API_BASE}/auth/login`, {
        email: 'admin@example.com',
        password: 'admin123',
        twoFactorCode: '123456' // This will likely fail, but let's see the response
      });
      
      console.log('2FA response status:', twoFactorResponse.status);
      console.log('2FA response data:', twoFactorResponse.data);
    } else {
      console.log('\n2. No 2FA required, testing permissions...');
      
      const token = loginResponse.data.token;
      const userId = loginResponse.data.user.id;
      
      // Test permissions endpoint
      console.log('\n3. Testing permissions endpoint...');
      const permissionsResponse = await axios.get(`${API_BASE}/users/${userId}/permissions`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('Permissions response status:', permissionsResponse.status);
      console.log('Permissions data:', permissionsResponse.data);
    }
    
  } catch (error) {
    console.error('Error in login flow test:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
  }
}

testLoginFlow(); 