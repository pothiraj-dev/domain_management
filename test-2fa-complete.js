const axios = require('axios');

async function test2FAComplete() {
  try {
    console.log('Testing complete 2FA flow...');
    
    // Step 1: Initial login (should require 2FA)
    console.log('Step 1: Initial login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    console.log('Login response:', loginResponse.data);
    
    if (loginResponse.data.requiresTwoFactor) {
      console.log('✅ 2FA required as expected');
      
      // Step 2: Complete 2FA login with a dummy code (this will fail, but we can see the flow)
      console.log('Step 2: Attempting 2FA with dummy code...');
      try {
        const twoFactorResponse = await axios.post('http://localhost:5000/api/auth/login', {
          email: 'admin@domain-system.com',
          password: 'admin123',
          twoFactorCode: '123456' // Dummy code
        });
        
        console.log('2FA response:', twoFactorResponse.data);
      } catch (error) {
        console.log('Expected 2FA failure:', error.response?.data);
      }
    }
    
  } catch (error) {
    console.log('❌ Test failed');
    
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Data:', error.response.data);
    } else {
      console.log('Error:', error.message);
    }
  }
}

test2FAComplete(); 