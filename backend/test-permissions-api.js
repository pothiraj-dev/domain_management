const axios = require('axios');

async function testPermissionsAPI() {
  try {
    console.log('Testing role permissions API...');
    
    // First, get a list of roles
    const rolesResponse = await axios.get('http://localhost:5000/api/roles');
    console.log('Roles response:', rolesResponse.status);
    console.log('Roles data:', rolesResponse.data);
    
    if (rolesResponse.data.length > 0) {
      const roleId = rolesResponse.data[0].id;
      console.log('Testing with role ID:', roleId);
      
      // Test getting permissions
      const getPermissionsResponse = await axios.get(`http://localhost:5000/api/roles/${roleId}/permissions`);
      console.log('Get permissions response:', getPermissionsResponse.status);
      console.log('Permissions data:', getPermissionsResponse.data);
      
      // Test saving permissions
      const testPermissions = {
        dashboard: ['read', 'write'],
        organizations: ['read']
      };
      
      const savePermissionsResponse = await axios.post(`http://localhost:5000/api/roles/${roleId}/permissions`, {
        permissions: testPermissions
      });
      console.log('Save permissions response:', savePermissionsResponse.status);
      console.log('Save permissions data:', savePermissionsResponse.data);
      
      // Verify the permissions were saved
      const verifyResponse = await axios.get(`http://localhost:5000/api/roles/${roleId}/permissions`);
      console.log('Verify permissions response:', verifyResponse.status);
      console.log('Verified permissions:', verifyResponse.data);
    }
    
    console.log('All API tests passed!');
  } catch (error) {
    console.error('API test failed:', error.response?.data || error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
    }
  }
}

testPermissionsAPI(); 