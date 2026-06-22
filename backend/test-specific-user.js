const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let adminToken = '';

async function testSpecificUser() {
  try {
    console.log('🧪 Testing Specific User Creation\n');

    // Step 1: Login as admin
    console.log('1. Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });

    if (loginResponse.data.requiresTwoFactorSetup) {
      console.log('✅ Admin needs 2FA setup - using provisional token');
      adminToken = loginResponse.data.provisionalToken;
    } else if (loginResponse.data.requiresTwoFactor) {
      console.log('❌ Admin has 2FA enabled - need to disable for testing');
      return;
    } else {
      console.log('✅ Admin login successful');
      adminToken = loginResponse.data.token;
    }

    // Step 2: Test the specific user data provided
    console.log('\n2. Testing user creation with provided data...');
    const userData = {
      name: 'Karthi',
      email: 'karthi@example.com',
      password: 'Webindia@123',
      role: 'user',
      status: 'active'
    };

    console.log('User data:', userData);

    try {
      const createResponse = await axios.post(`${BASE_URL}/users`, userData, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✅ User created successfully!');
      console.log('Response:', createResponse.data);
    } catch (error) {
      console.log('❌ User creation failed:');
      console.log('Status:', error.response?.status);
      console.log('Status Text:', error.response?.statusText);
      console.log('Error Data:', error.response?.data);
      
      if (error.response?.data?.errors) {
        console.log('\nValidation errors:');
        error.response.data.errors.forEach(err => {
          console.log(`- ${err.path || err.param}: ${err.msg}`);
        });
      }
      
      if (error.response?.data?.message) {
        console.log('\nError message:', error.response.data.message);
      }
    }

    console.log('\n🎉 Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testSpecificUser(); 