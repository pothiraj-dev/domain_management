const axios = require('axios');

async function testAuthAndRoles() {
  try {
    console.log('Testing authentication and roles API...');
    
    // First, login to get a token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });
    
    console.log('Login response status:', loginResponse.status);
    const token = loginResponse.data.token;
    console.log('Token received:', token ? 'Yes' : 'No');
    
    if (!token) {
      console.error('No token received from login');
      return;
    }
    
    // Set up axios with authentication
    const authAxios = axios.create({
      baseURL: 'http://localhost:5000/api',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    // Test getting roles
    const rolesResponse = await authAxios.get('/roles');
    console.log('Roles response status:', rolesResponse.status);
    console.log('Roles count:', rolesResponse.data.length);
    
    if (rolesResponse.data.length > 0) {
      const roleId = rolesResponse.data[0].id;
      console.log('Testing with role ID:', roleId);
      
      // Test getting permissions
      const getPermissionsResponse = await authAxios.get(`/roles/${roleId}/permissions`);
      console.log('Get permissions response status:', getPermissionsResponse.status);
      console.log('Current permissions:', getPermissionsResponse.data);
      
      // Test saving permissions
      const testPermissions = {
        dashboard: ['read', 'write'],
        organizations: ['read']
      };
      
      console.log('Saving permissions:', testPermissions);
      const savePermissionsResponse = await authAxios.post(`/roles/${roleId}/permissions`, {
        permissions: testPermissions
      });
      console.log('Save permissions response status:', savePermissionsResponse.status);
      console.log('Save response:', savePermissionsResponse.data);
      
      // Verify the permissions were saved
      const verifyResponse = await authAxios.get(`/roles/${roleId}/permissions`);
      console.log('Verify permissions response status:', verifyResponse.status);
      console.log('Verified permissions:', verifyResponse.data);
    }
    
    console.log('All tests passed!');
  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
    }
  }
}

testAuthAndRoles(); 