const axios = require('axios');

async function testPermissionsEndpoint() {
  try {
    console.log('Testing permissions endpoint...');
    
    // First, try to login to get a token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    console.log('Login successful');
    const token = loginResponse.data.token;
    
    // Test the permissions endpoint
    const permissionsResponse = await axios.get('http://localhost:5000/api/users/1/permissions', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Permissions endpoint working');
    console.log('Permissions:', permissionsResponse.data);
    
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

testPermissionsEndpoint(); 