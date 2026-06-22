const axios = require('axios');

async function testBackendConnection() {
  try {
    console.log('Testing backend connection...');
    
    // Test basic connectivity
    const response = await axios.get('http://localhost:5000/api/roles', {
      timeout: 5000
    });
    
    console.log('✅ Backend is accessible');
    console.log('Response:', response.data);
    
  } catch (error) {
    console.log('❌ Backend connection failed');
    
    if (error.code === 'ECONNREFUSED') {
      console.log('Server is not running on port 5000');
    } else if (error.response) {
      console.log('Server responded with status:', error.response.status);
      console.log('Response data:', error.response.data);
    } else {
      console.log('Error:', error.message);
    }
  }
}

testBackendConnection(); 