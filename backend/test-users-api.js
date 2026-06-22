const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testUsersAPI() {
  try {
    console.log('🧪 TESTING USERS API');
    console.log('====================\n');

    // First, let's test the login to get a token
    console.log('1. Testing login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'raj@webindia.com',
      password: 'password123' // You might need to adjust this password
    });
    
    console.log('Login response status:', loginResponse.status);
    
    if (loginResponse.data.requiresTwoFactor) {
      console.log('2FA required, testing with 2FA code...');
      const twoFactorResponse = await axios.post(`${API_BASE}/auth/login`, {
        email: 'raj@webindia.com',
        password: 'password123',
        twoFactorCode: '123456' // This will likely fail, but let's see the response
      });
      console.log('2FA response status:', twoFactorResponse.status);
    } else {
      console.log('No 2FA required, proceeding with API test...');
      
      const token = loginResponse.data.token;
      console.log('Token received:', token ? 'Yes' : 'No');
      
      if (token) {
        // Test users endpoint
        console.log('\n2. Testing /api/users endpoint...');
        const usersResponse = await axios.get(`${API_BASE}/users`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('Users API response status:', usersResponse.status);
        console.log('Users count:', usersResponse.data.length);
        console.log('First user:', usersResponse.data[0] ? {
          id: usersResponse.data[0].id,
          name: usersResponse.data[0].name,
          email: usersResponse.data[0].email,
          role: usersResponse.data[0].role,
          role_name: usersResponse.data[0].role_name
        } : 'No users found');
        
        console.log('\n✅ Users API is working correctly!');
      }
    }
    
  } catch (error) {
    console.error('❌ Error testing users API:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
  }
}

testUsersAPI(); 