const axios = require('axios');

async function test2FADebug() {
  try {
    console.log('🔍 Debugging 2FA Login Issue...');
    
    // Test 1: Initial login
    console.log('\n1. Testing initial login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    console.log('✅ Initial login response:', {
      requiresTwoFactor: loginResponse.data.requiresTwoFactor,
      userId: loginResponse.data.userId,
      message: loginResponse.data.message
    });
    
    // Test 2: 2FA verification with exact same format as frontend
    console.log('\n2. Testing 2FA verification (frontend format)...');
    try {
      const twoFactorResponse = await axios.post('http://localhost:5000/api/auth/login', {
        email: 'admin@domain-system.com',
        password: 'admin123',
        twoFactorCode: '123456'
      });
      
      console.log('✅ 2FA verification successful:', twoFactorResponse.data);
      
    } catch (twoFactorError) {
      console.log('❌ 2FA verification failed:');
      console.log('Status:', twoFactorError.response?.status);
      console.log('Data:', twoFactorError.response?.data);
      console.log('Headers:', twoFactorError.response?.headers);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

test2FADebug(); 