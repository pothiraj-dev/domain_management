const axios = require('axios');

async function testServer() {
  try {
    console.log('Testing server endpoints...');
    
    // Test if server is running
    const baseUrl = 'http://localhost:5000';
    
    // Test basic server response
    try {
      const response = await axios.get(`${baseUrl}/api/auth/test`);
      console.log('✅ Server is running');
    } catch (error) {
      if (error.response) {
        console.log('✅ Server is running (got response)');
      } else {
        console.log('❌ Server is not running');
        return;
      }
    }
    
    // Test activity logs endpoint
    try {
      const response = await axios.get(`${baseUrl}/api/activity-logs`);
      console.log('✅ Activity logs endpoint is working');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Activity logs endpoint exists (requires auth)');
      } else {
        console.log('❌ Activity logs endpoint not found:', error.message);
      }
    }
    
    // Test activity logs stats endpoint
    try {
      const response = await axios.get(`${baseUrl}/api/activity-logs/stats`);
      console.log('✅ Activity logs stats endpoint is working');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Activity logs stats endpoint exists (requires auth)');
      } else {
        console.log('❌ Activity logs stats endpoint not found:', error.message);
      }
    }
    
    console.log('\n🔧 If endpoints are not found, check:');
    console.log('1. Backend server is running (npm start)');
    console.log('2. Routes are properly registered in app.js');
    console.log('3. Controller files exist and are correct');
    
  } catch (error) {
    console.error('Error testing server:', error.message);
  }
}

testServer(); 