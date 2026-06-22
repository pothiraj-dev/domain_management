const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testUserCreationComplete() {
  try {
    console.log('🧪 Complete User Creation Test\n');

    // Step 1: Try to login and get token
    console.log('1. Attempting login...');
    let token = null;
    let userId = null;
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login response received');
      console.log('Response:', loginResponse.data);
      
      if (loginResponse.data.token) {
        token = loginResponse.data.token;
        console.log('✅ Got regular token');
      } else if (loginResponse.data.provisionalToken) {
        token = loginResponse.data.provisionalToken;
        console.log('✅ Got provisional token');
      } else if (loginResponse.data.requiresTwoFactor) {
        userId = loginResponse.data.userId;
        console.log(`❌ 2FA required for user ID: ${userId}`);
        console.log('Cannot proceed with 2FA enabled');
        return;
      } else {
        console.log('❌ No token received');
        console.log('Full response:', loginResponse.data);
        return;
      }
    } catch (error) {
      console.log('❌ Login failed:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      return;
    }

    if (!token) {
      console.log('❌ No token available for testing');
      return;
    }

    // Step 2: Test user creation with unique email
    console.log('\n2. Testing user creation...');
    const timestamp = Date.now();
    const userData = {
      name: 'Test User',
      email: `testuser${timestamp}@example.com`,
      password: 'TestPassword123!',
      role: 'user',
      status: 'active'
    };

    console.log('User data being sent:', JSON.stringify(userData, null, 2));

    try {
      const createResponse = await axios.post(`${BASE_URL}/users`, userData, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ User created successfully!');
      console.log('Response:', createResponse.data);
    } catch (error) {
      console.log('❌ User creation failed:');
      console.log('Status:', error.response?.status);
      console.log('Status Text:', error.response?.statusText);
      
      if (error.response?.data) {
        console.log('\n📋 Error Response Data:');
        console.log(JSON.stringify(error.response.data, null, 2));
        
        if (error.response.data.errors && Array.isArray(error.response.data.errors)) {
          console.log('\n🔍 Validation Errors:');
          error.response.data.errors.forEach((err, index) => {
            console.log(`Error ${index + 1}:`);
            console.log(`  - Field: ${err.path || err.param || 'unknown'}`);
            console.log(`  - Message: ${err.msg}`);
            console.log(`  - Value: ${err.value || 'not provided'}`);
            console.log(`  - Location: ${err.location || 'body'}`);
          });
        }
        
        // This is what the frontend would see
        console.log('\n🎯 Frontend Error Message:');
        console.log(error.response.data.message || 'Error saving user');
      }
      
      console.log('\n🔍 Full Error Object:');
      console.log(JSON.stringify(error.response?.data, null, 2));
    }

    console.log('\n🎉 Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testUserCreationComplete(); 