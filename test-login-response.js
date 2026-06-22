const axios = require('axios');

async function testLoginResponse() {
  try {
    console.log('Testing login response...');
    
    // Test login
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    console.log('✅ Login successful');
    console.log('Response data:', loginResponse.data);
    console.log('Token type:', typeof loginResponse.data.token);
    console.log('Token length:', loginResponse.data.token?.length);
    console.log('User ID:', loginResponse.data.user?.id);
    
    const token = loginResponse.data.token;
    
    // Test a simple authenticated request
    const testResponse = await axios.get('http://localhost:5000/api/users', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Authenticated request successful');
    console.log('Users count:', testResponse.data.length);
    
  } catch (error) {
    console.log('❌ Test failed');
    
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Data:', error.response.data);
      console.log('Headers:', error.response.headers);
    } else {
      console.log('Error:', error.message);
    }
  }
}

testLoginResponse(); 