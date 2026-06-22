const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let adminToken = '';

async function testUserCreation() {
  try {
    console.log('🧪 Testing User Creation with Validation\n');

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

    // Step 2: Test user creation with valid data
    console.log('\n2. Testing user creation with valid data...');
    const validUserData = {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'TestPass123',
      role: 'user'
    };

    try {
      const createResponse = await axios.post(`${BASE_URL}/users`, validUserData, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('✅ User created successfully:', createResponse.data);
    } catch (error) {
      console.log('❌ User creation failed:');
      console.log('Status:', error.response?.status);
      console.log('Error:', error.response?.data);
      
      if (error.response?.data?.errors) {
        console.log('\nValidation errors:');
        error.response.data.errors.forEach(err => {
          console.log(`- ${err.path}: ${err.msg}`);
        });
      }
    }

    // Step 3: Test user creation with invalid password
    console.log('\n3. Testing user creation with invalid password...');
    const invalidPasswordData = {
      name: 'Test User 2',
      email: 'testuser2@example.com',
      password: 'weak', // Too short and missing uppercase/number
      role: 'user'
    };

    try {
      await axios.post(`${BASE_URL}/users`, invalidPasswordData, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('❌ Should have failed with weak password');
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Correctly rejected weak password');
        if (error.response?.data?.errors) {
          console.log('Validation errors:');
          error.response.data.errors.forEach(err => {
            console.log(`- ${err.path}: ${err.msg}`);
          });
        }
      } else {
        console.log('❌ Unexpected error:', error.response?.data);
      }
    }

    // Step 4: Test user creation with missing password
    console.log('\n4. Testing user creation with missing password...');
    const missingPasswordData = {
      name: 'Test User 3',
      email: 'testuser3@example.com',
      role: 'user'
      // No password field
    };

    try {
      await axios.post(`${BASE_URL}/users`, missingPasswordData, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log('❌ Should have failed with missing password');
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Correctly rejected missing password');
        if (error.response?.data?.errors) {
          console.log('Validation errors:');
          error.response.data.errors.forEach(err => {
            console.log(`- ${err.path}: ${err.msg}`);
          });
        }
      } else {
        console.log('❌ Unexpected error:', error.response?.data);
      }
    }

    console.log('\n🎉 User Creation Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testUserCreation(); 