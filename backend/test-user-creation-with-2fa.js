const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testUserCreationWith2FA() {
  try {
    console.log('🧪 Testing User Creation with 2FA Flow\n');

    // Step 1: Login as admin (will require 2FA)
    console.log('1. Testing login (will require 2FA)...');
    let userId = null;
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login response received');
      console.log('Response:', loginResponse.data);
      
      if (loginResponse.data.requiresTwoFactor) {
        userId = loginResponse.data.userId;
        console.log('✅ 2FA required for user ID:', userId);
      } else if (loginResponse.data.token) {
        console.log('✅ Got regular token (no 2FA required)');
        // Continue with user creation test
        await testUserCreation(loginResponse.data.token);
        return;
      } else {
        console.log('❌ Unexpected login response');
        console.log('Full response:', loginResponse.data);
        return;
      }
    } catch (error) {
      console.log('❌ Login failed:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      return;
    }

    if (!userId) {
      console.log('❌ No user ID available for 2FA');
      return;
    }

    // Step 2: Get 2FA setup status
    console.log('\n2. Checking 2FA setup status...');
    try {
      const setupResponse = await axios.get(`${BASE_URL}/2fa/setup/${userId}`);
      console.log('✅ 2FA setup status:', setupResponse.data);
      
      if (setupResponse.data.isEnabled) {
        console.log('✅ 2FA is enabled for this user');
      } else {
        console.log('❌ 2FA is not enabled');
        return;
      }
    } catch (error) {
      console.log('❌ Failed to get 2FA setup status:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      return;
    }

    // Step 3: For testing, let's disable 2FA temporarily
    console.log('\n3. Temporarily disabling 2FA for testing...');
    try {
      const disableResponse = await axios.post(`${BASE_URL}/2fa/disable/${userId}`, {
        adminOverride: true
      });
      console.log('✅ 2FA disabled:', disableResponse.data);
    } catch (error) {
      console.log('❌ Failed to disable 2FA:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      return;
    }

    // Step 4: Login again without 2FA
    console.log('\n4. Logging in again (should not require 2FA)...');
    try {
      const loginResponse2 = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Second login successful!');
      
      if (loginResponse2.data.token) {
        console.log('✅ Got token for user creation');
        await testUserCreation(loginResponse2.data.token);
      } else {
        console.log('❌ No token received');
        console.log('Full response:', loginResponse2.data);
      }
    } catch (error) {
      console.log('❌ Second login failed:');
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

async function testUserCreation(token) {
  console.log('\n5. Testing user creation...');
  const userData = {
    name: 'Karthi',
    email: 'karthi@example.com',
    password: 'Webindia@123',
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
    }
    
    console.log('\n🔍 Full Error Object:');
    console.log(JSON.stringify(error.response?.data, null, 2));
  }
}

testUserCreationWith2FA(); 