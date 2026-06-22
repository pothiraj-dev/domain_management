const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testSmtpEndpoints() {
  console.log('🧪 Testing SMTP API Endpoints...\n');

  try {
    // Test GET endpoint
    console.log('1. Testing GET /smtp-settings...');
    try {
      const getResponse = await axios.get(`${BASE_URL}/smtp-settings`);
      console.log('✅ GET /smtp-settings working');
      console.log('   Response:', getResponse.data);
    } catch (error) {
      console.log('❌ GET /smtp-settings failed:', error.response?.status, error.response?.data?.message || error.message);
    }

    // Test POST endpoint (save)
    console.log('\n2. Testing POST /smtp-settings...');
    const testData = {
      smtp_server: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_username: 'test@gmail.com',
      smtp_password: 'test-password',
      from_email: 'test@gmail.com',
      to_email: 'admin@test.com'
    };

    try {
      const saveResponse = await axios.post(`${BASE_URL}/smtp-settings`, testData);
      console.log('✅ POST /smtp-settings working');
      console.log('   Response:', saveResponse.data);
    } catch (error) {
      console.log('❌ POST /smtp-settings failed:', error.response?.status, error.response?.data?.message || error.message);
    }

    // Test POST endpoint (test)
    console.log('\n3. Testing POST /smtp-settings/test...');
    try {
      const testResponse = await axios.post(`${BASE_URL}/smtp-settings/test`, testData);
      console.log('✅ POST /smtp-settings/test working');
      console.log('   Response:', testResponse.data);
    } catch (error) {
      console.log('❌ POST /smtp-settings/test failed:', error.response?.status, error.response?.data?.message || error.message);
    }

    console.log('\n🎉 SMTP API endpoints test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testSmtpEndpoints(); 