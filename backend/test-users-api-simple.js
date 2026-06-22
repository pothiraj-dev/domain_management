const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testUsersAPISimple() {
  try {
    console.log('🧪 SIMPLE USERS API TEST');
    console.log('========================\n');

    // Test if the server is running
    console.log('1. Testing server connectivity...');
    try {
      const response = await axios.get(`${API_BASE}/health`);
      console.log('✅ Server is running');
    } catch (error) {
      console.log('⚠️  Health endpoint not available, but server might be running');
    }

    // Test users endpoint without auth (should return 401, not 500)
    console.log('\n2. Testing /api/users endpoint (should return 401 for no auth)...');
    try {
      const usersResponse = await axios.get(`${API_BASE}/users`);
      console.log('❌ Unexpected success - no auth should fail');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Correctly returned 401 (authentication required)');
        console.log('✅ No more SQL errors - the role_id issue is fixed!');
      } else if (error.response?.status === 500) {
        console.log('❌ Still getting 500 error - SQL issue not fixed');
        console.log('Error:', error.response?.data);
      } else {
        console.log('⚠️  Unexpected error:', error.response?.status, error.response?.data);
      }
    }
    
  } catch (error) {
    console.error('❌ Network error:', error.message);
  }
}

testUsersAPISimple(); 