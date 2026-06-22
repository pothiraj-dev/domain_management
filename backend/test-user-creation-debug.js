const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testUserCreationDebug() {
  try {
    console.log('🧪 Debugging User Creation Validation Error\n');

    // Step 1: Login as admin
    console.log('1. Testing login...');
    let token = null;
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login successful!');
      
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
      console.log('Status:', error.response?.status);
      console.log('Data:', error.response?.data);
      return;
    }

    if (!token) {
      console.log('❌ No token available for testing');
      return;
    }

    // Step 2: Test user creation with the exact data from the error
    console.log('\n2. Testing user creation with exact data...');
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

    console.log('\n🎉 Debug Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testUserCreationDebug(); 