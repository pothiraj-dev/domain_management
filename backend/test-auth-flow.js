const axios = require('axios');

async function testAuthFlow() {
  try {
    console.log('🧪 Testing Complete Authentication and 2FA Flow...');
    
    // Step 1: Test login (should return requiresTwoFactor: true)
    console.log('\n1. Testing initial login...');
    try {
      const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Initial login successful');
      console.log('Response:', {
        requiresTwoFactor: loginResponse.data.requiresTwoFactor,
        requiresTwoFactorSetup: loginResponse.data.requiresTwoFactorSetup,
        userId: loginResponse.data.userId
      });
      
      if (loginResponse.data.requiresTwoFactor) {
        // Step 2: Test 2FA verification
        console.log('\n2. Testing 2FA verification...');
        console.log('Note: You need to enter a valid 6-digit code from Google Authenticator');
        console.log('For testing, we\'ll use a dummy code (this will fail but show the flow)');
        
        try {
          const twoFactorResponse = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'admin@domain-system.com',
            password: 'admin123',
            twoFactorCode: '123456' // This will fail, but shows the correct flow
          });
          
          console.log('✅ 2FA verification successful');
          console.log('Token:', twoFactorResponse.data.token ? 'Present' : 'Missing');
          
        } catch (twoFactorError) {
          if (twoFactorError.response?.status === 401) {
            console.log('✅ 2FA verification flow working (expected 401 for invalid code)');
            console.log('Error message:', twoFactorError.response.data.message);
          } else {
            console.log('❌ 2FA verification failed:', twoFactorError.response?.status, twoFactorError.response?.data);
          }
        }
      }
      
    } catch (loginError) {
      console.log('❌ Login failed:', loginError.response?.status, loginError.response?.data);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testAuthFlow(); 