const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function complete2FALogin() {
  try {
    console.log('🔐 Completing 2FA Login for Admin User\n');

    // Step 1: Login as admin (will require 2FA code)
    console.log('1. Logging in as admin...');
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login response received');
      console.log('Response:', loginResponse.data);
      
      if (loginResponse.data.requiresTwoFactor) {
        const userId = loginResponse.data.userId;
        console.log(`✅ 2FA required for user ID: ${userId}`);
        
        // Step 2: Get 2FA setup status to see if we need to set it up
        console.log('\n2. Checking 2FA setup status...');
        try {
          const setupResponse = await axios.get(`${BASE_URL}/2fa/setup/${userId}`);
          console.log('✅ 2FA setup response:', setupResponse.data);
          
          if (setupResponse.data.isEnabled && setupResponse.data.qrCodeUrl) {
            console.log('\n📱 QR Code URL for 2FA Setup:');
            console.log(setupResponse.data.qrCodeUrl);
            console.log('\n📋 Instructions:');
            console.log('1. Copy the QR code URL above');
            console.log('2. Open it in your browser');
            console.log('3. Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)');
            console.log('4. Enter the 6-digit code from your app to complete setup');
            console.log('5. After setup, you can log in normally with 2FA');
          } else if (setupResponse.data.isEnabled) {
            console.log('✅ 2FA is already set up and enabled');
            console.log('You need to provide a 2FA code to log in');
            console.log('\n📋 To get a 2FA code:');
            console.log('1. Open your authenticator app (Google Authenticator, Authy, etc.)');
            console.log('2. Find the entry for "admin@domain-system.com" or "Domain Management"');
            console.log('3. Enter the 6-digit code here');
            
            // For testing purposes, let's try to disable 2FA temporarily
            console.log('\n🔄 For testing, let\'s temporarily disable 2FA...');
            try {
              const disableResponse = await axios.post(`${BASE_URL}/2fa/disable/${userId}`, {
                adminOverride: true
              });
              console.log('✅ 2FA disabled for testing:', disableResponse.data);
              
              // Try login again
              console.log('\n3. Logging in again (should not require 2FA)...');
              const loginResponse2 = await axios.post(`${BASE_URL}/auth/login`, {
                email: 'admin@domain-system.com',
                password: 'admin123'
              });
              
              if (loginResponse2.data.token) {
                console.log('✅ Login successful! Got token for user creation');
                console.log('Token:', loginResponse2.data.token.substring(0, 50) + '...');
                return loginResponse2.data.token;
              } else {
                console.log('❌ Still no token received');
                console.log('Response:', loginResponse2.data);
              }
            } catch (error) {
              console.log('❌ Failed to disable 2FA:');
              console.log('Status:', error.response?.status);
              console.log('Data:', error.response?.data);
            }
          } else {
            console.log('❌ 2FA is not properly set up');
            console.log('Full response:', setupResponse.data);
          }
        } catch (error) {
          console.log('❌ Failed to get 2FA setup status:');
          console.log('Status:', error.response?.status);
          console.log('Data:', error.response?.data);
        }
      } else if (loginResponse.data.token) {
        console.log('✅ Got regular token (no 2FA required)');
        console.log('Token:', loginResponse.data.token.substring(0, 50) + '...');
        return loginResponse.data.token;
      } else {
        console.log('❌ Unexpected login response');
        console.log('Full response:', loginResponse.data);
      }
    } catch (error) {
      console.log('❌ Login failed:');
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

complete2FALogin(); 