const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testAdminAccess() {
  try {
    console.log('🧪 Testing Admin Access...');
    
    // Test health endpoint first
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${API_BASE}/health`);
    console.log('✅ Health check passed:', healthResponse.data.message);
    
    // Test login to get admin token
    console.log('\n2. Testing admin login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    if (loginResponse.data.token) {
      console.log('✅ Admin login successful');
      const token = loginResponse.data.token;
      
      // Test user profile to verify role
      console.log('\n3. Testing user profile...');
      const profileResponse = await axios.get(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ User profile retrieved:');
      console.log('   ID:', profileResponse.data.id);
      console.log('   Name:', profileResponse.data.name);
      console.log('   Email:', profileResponse.data.email);
      console.log('   Role:', profileResponse.data.role);
      console.log('   Status:', profileResponse.data.status);
      
      if (profileResponse.data.role === 'admin') {
        console.log('✅ User has admin role - should be able to access admin-settings');
      } else {
        console.log('❌ User does not have admin role');
      }
      
      // Test 2FA status endpoint
      console.log('\n4. Testing 2FA status endpoint...');
      try {
        const twoFactorResponse = await axios.get(`${API_BASE}/2fa/status`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        console.log('✅ 2FA status endpoint working:', twoFactorResponse.data);
      } catch (error) {
        console.log('⚠️ 2FA status endpoint error:', error.response?.status, error.response?.data?.message);
      }
      
    } else {
      console.log('❌ Admin login failed - no token received');
    }
    
    console.log('\n🎉 Admin access test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${API_BASE}/health`);
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  console.log('🔍 Checking if server is running...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   cd backend && node start-server.js');
    return;
  }
  
  await testAdminAccess();
}

main(); 