const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testUserCreationFix() {
  try {
    console.log('🧪 Testing User Creation Fix\n');

    // Step 1: Test login with detailed error reporting
    console.log('1. Testing login...');
    let token = null;
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login successful!');
      console.log('Response keys:', Object.keys(loginResponse.data));
      
      if (loginResponse.data.token) {
        token = loginResponse.data.token;
        console.log('✅ Got regular token');
      } else if (loginResponse.data.provisionalToken) {
        token = loginResponse.data.provisionalToken;
        console.log('✅ Got provisional token');
      } else {
        console.log('❌ No token received');
        console.log('Full response:', loginResponse.data);
        return;
      }
    } catch (error) {
      console.log('❌ Login failed:');
      console.log('Error type:', error.constructor.name);
      console.log('Error message:', error.message);
      console.log('Response status:', error.response?.status);
      console.log('Response data:', error.response?.data);
      console.log('Full error:', error);
      return;
    }

    if (!token) {
      console.log('❌ No token available for testing');
      return;
    }

    // Step 2: Test user creation with the token
    console.log('\n2. Testing user creation...');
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
      console.log('Error Data:', error.response?.data);
      console.log('Error Message:', error.message);
      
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
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
  }
}

testUserCreationFix(); 