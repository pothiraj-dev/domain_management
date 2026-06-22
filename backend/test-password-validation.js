const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let adminToken = '';

async function testPasswordValidation() {
  try {
    console.log('🧪 Testing Password Validation\n');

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

    // Test cases for password validation
    const testCases = [
      {
        name: 'Valid Password',
        data: {
          name: 'Test User',
          email: 'testuser@example.com',
          password: 'TestPass123',
          role: 'user'
        },
        shouldPass: true
      },
      {
        name: 'Password Too Short',
        data: {
          name: 'Test User 2',
          email: 'testuser2@example.com',
          password: 'Test1',
          role: 'user'
        },
        shouldPass: false,
        expectedError: 'Password must be at least 8 characters long'
      },
      {
        name: 'Password Missing Uppercase',
        data: {
          name: 'Test User 3',
          email: 'testuser3@example.com',
          password: 'testpass123',
          role: 'user'
        },
        shouldPass: false,
        expectedError: 'Password must contain at least one uppercase letter'
      },
      {
        name: 'Password Missing Lowercase',
        data: {
          name: 'Test User 4',
          email: 'testuser4@example.com',
          password: 'TESTPASS123',
          role: 'user'
        },
        shouldPass: false,
        expectedError: 'Password must contain at least one lowercase letter'
      },
      {
        name: 'Password Missing Number',
        data: {
          name: 'Test User 5',
          email: 'testuser5@example.com',
          password: 'TestPass',
          role: 'user'
        },
        shouldPass: false,
        expectedError: 'Password must contain at least one number'
      },
      {
        name: 'Missing Password',
        data: {
          name: 'Test User 6',
          email: 'testuser6@example.com',
          role: 'user'
        },
        shouldPass: false,
        expectedError: 'Password must be at least 8 characters long'
      }
    ];

    for (const testCase of testCases) {
      console.log(`\n2. Testing: ${testCase.name}`);
      
      try {
        const response = await axios.post(`${BASE_URL}/users`, testCase.data, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        
        if (testCase.shouldPass) {
          console.log('✅ Test passed - User created successfully');
        } else {
          console.log('❌ Test failed - Should have rejected invalid password');
        }
      } catch (error) {
        if (error.response?.status === 400) {
          const errors = error.response.data.errors || [];
          const passwordErrors = errors.filter(err => err.path === 'password' || err.param === 'password');
          
          if (testCase.shouldPass) {
            console.log('❌ Test failed - Should have passed');
            console.log('Errors:', errors.map(e => `${e.path}: ${e.msg}`));
          } else {
            console.log('✅ Test passed - Correctly rejected invalid password');
            if (passwordErrors.length > 0) {
              console.log('Password errors:', passwordErrors.map(e => e.msg));
            }
            if (testCase.expectedError) {
              const hasExpectedError = passwordErrors.some(e => e.msg.includes(testCase.expectedError.split(' ')[0]));
              console.log(`Expected error found: ${hasExpectedError ? '✅' : '❌'}`);
            }
          }
        } else {
          console.log('❌ Unexpected error:', error.response?.data || error.message);
        }
      }
    }

    console.log('\n🎉 Password Validation Test Completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testPasswordValidation(); 