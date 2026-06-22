const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function get2FASetupURL() {
  try {
    console.log('🔐 Getting 2FA Setup URL for Admin User\n');

    // Step 1: Login as admin (will get provisional token)
    console.log('1. Logging in as admin...');
    
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@domain-system.com',
        password: 'admin123'
      });
      
      console.log('✅ Login response received');
      console.log('Response:', loginResponse.data);
      
      if (loginResponse.data.requiresTwoFactorSetup) {
        const userId = loginResponse.data.userId;
        console.log(`✅ 2FA setup required for user ID: ${userId}`);
        
        // Step 2: Get 2FA setup URL
        console.log('\n2. Getting 2FA setup URL...');
        try {
          const setupResponse = await axios.get(`${BASE_URL}/2fa/setup/${userId}`);
          console.log('✅ 2FA setup response:', setupResponse.data);
          
          if (setupResponse.data.qrCodeUrl) {
            console.log('\n📱 QR Code URL for 2FA Setup:');
            console.log(setupResponse.data.qrCodeUrl);
            console.log('\n📋 Instructions:');
            console.log('1. Copy the QR code URL above');
            console.log('2. Open it in your browser');
            console.log('3. Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)');
            console.log('4. Enter the 6-digit code from your app to complete setup');
            console.log('5. After setup, you can log in normally with 2FA');
          } else {
            console.log('❌ No QR code URL received');
            console.log('Full response:', setupResponse.data);
          }
        } catch (error) {
          console.log('❌ Failed to get 2FA setup URL:');
          console.log('Status:', error.response?.status);
          console.log('Data:', error.response?.data);
        }
      } else if (loginResponse.data.token) {
        console.log('✅ Got regular token (2FA already set up)');
        console.log('You can now create users normally');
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

get2FASetupURL(); 