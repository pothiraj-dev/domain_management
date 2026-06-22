const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testRoleCreation() {
  try {
    console.log('🧪 Testing User Creation with Different Roles\n');

    // Step 1: Try to login and get token
    console.log('1. Attempting login...');
    let token = null;
    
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
        console.log('❌ 2FA required - cannot proceed');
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

    // Step 2: Test user creation with different roles
    const testCases = [
      {
        name: 'Test User Role',
        email: `testuser${Date.now()}@example.com`,
        password: 'TestPassword123!',
        role: 'user',
        status: 'active'
      },
      {
        name: 'Test Domain Management Role',
        email: `domainmgmt${Date.now()}@example.com`,
        password: 'TestPassword123!',
        role: 'Domain Management',
        status: 'active'
      },
      {
        name: 'Test Admin Role',
        email: `testadmin${Date.now()}@example.com`,
        password: 'TestPassword123!',
        role: 'admin',
        status: 'active'
      }
    ];

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      console.log(`\n${i + 2}. Testing user creation with role: "${testCase.role}"`);
      console.log('User data:', JSON.stringify(testCase, null, 2));

      try {
        const createResponse = await axios.post(`${BASE_URL}/users`, testCase, {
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
          console.log('Error Response:', JSON.stringify(error.response.data, null, 2));
        }
      }
    }

    console.log('\n🎉 Role Creation Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testRoleCreation(); 