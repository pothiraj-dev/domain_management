const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testDomainEmail() {
  console.log('🧪 Testing Domain Email Endpoint...\n');

  try {
    // Test POST endpoint (send domain details email)
    console.log('1. Testing POST /domains/send-details-email...');
    const testData = {
      domainId: 1, // Assuming domain ID 1 exists
      emailAddress: 'test@example.com'
    };

    try {
      const response = await axios.post(`${BASE_URL}/domains/send-details-email`, testData);
      console.log('✅ POST /domains/send-details-email working');
      console.log('   Response:', response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ POST /domains/send-details-email endpoint exists (authentication required)');
      } else {
        console.log('❌ POST /domains/send-details-email failed:', error.response?.status, error.response?.data?.message || error.message);
      }
    }

    console.log('\n🎉 Domain email endpoint test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testDomainEmail(); 