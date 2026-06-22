const axios = require('axios');

async function testRolesEndpoint() {
  try {
    console.log('🧪 Testing roles endpoint...');
    
    // Test the roles endpoint
    const response = await axios.get('http://localhost:5000/api/roles', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      }
    });
    
    console.log('✅ Roles endpoint working!');
    console.log('Response status:', response.status);
    console.log('Response data:', response.data);
    
  } catch (error) {
    console.error('❌ Error testing roles endpoint:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

testRolesEndpoint(); 