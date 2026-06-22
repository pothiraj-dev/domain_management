const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testUserPermissionsAPI() {
  try {
    console.log('🧪 TESTING USER PERMISSIONS API');
    console.log('================================\n');

    // Test 1: Check if we can get user info
    console.log('1. Testing user info...');
    try {
      const response = await axios.get(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      console.log('✅ User info endpoint working');
      console.log('User:', response.data);
    } catch (error) {
      console.log('❌ User info endpoint failed:', error.response?.data || error.message);
      console.log('This is expected if not logged in');
    }

    // Test 2: Test permissions endpoint directly with a known user ID
    console.log('\n2. Testing permissions endpoint for user ID 6 (raj@webindia.com)...');
    try {
      const response = await axios.get(`${API_BASE}/users/6/permissions`);
      console.log('✅ Permissions endpoint working');
      console.log('Permissions response:', response.data);
      
      // Check specifically for organizations
      const orgPermissions = response.data.organizations || [];
      console.log(`\nOrganizations permissions: [${orgPermissions.join(', ')}]`);
      console.log(`Has 'create' permission: ${orgPermissions.includes('create')}`);
      console.log(`Has 'update' permission: ${orgPermissions.includes('update')}`);
      console.log(`Has 'read' permission: ${orgPermissions.includes('read')}`);
      
    } catch (error) {
      console.log('❌ Permissions endpoint failed:', error.response?.data || error.message);
    }

    // Test 3: Test with authentication (if we have a token)
    const token = localStorage.getItem('token');
    if (token) {
      console.log('\n3. Testing permissions endpoint with authentication...');
      try {
        // First get current user
        const userResponse = await axios.get(`${API_BASE}/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const userId = userResponse.data.id;
        console.log(`Current user ID: ${userId}`);
        
        const permissionsResponse = await axios.get(`${API_BASE}/users/${userId}/permissions`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        console.log('✅ Authenticated permissions endpoint working');
        console.log('Permissions:', permissionsResponse.data);
        
      } catch (error) {
        console.log('❌ Authenticated permissions endpoint failed:', error.response?.data || error.message);
      }
    } else {
      console.log('\n3. Skipping authenticated test - no token available');
    }

    console.log('\n🎯 DIAGNOSIS:');
    console.log('=============');
    console.log('If the permissions endpoint returns the correct permissions');
    console.log('but frontend buttons are not showing, the issue is:');
    console.log('1. Frontend not calling the permissions API');
    console.log('2. Frontend using default permissions instead of API permissions');
    console.log('3. Permission names mismatch in frontend');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testUserPermissionsAPI(); 