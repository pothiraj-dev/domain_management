const { pool } = require('./config/database');

async function testRoles() {
  try {
    console.log('Testing roles functionality...');
    
    // Check if roles table exists
    const [rolesTables] = await pool.query("SHOW TABLES LIKE 'roles'");
    console.log('Roles table exists:', rolesTables.length > 0);
    
    // Check if role_permissions table exists
    const [permissionsTables] = await pool.query("SHOW TABLES LIKE 'role_permissions'");
    console.log('Role permissions table exists:', permissionsTables.length > 0);
    
    // Check roles data
    const [roles] = await pool.query('SELECT * FROM roles');
    console.log('Roles found:', roles.length);
    console.log('Roles:', roles);
    
    // Check permissions data
    const [permissions] = await pool.query('SELECT * FROM role_permissions');
    console.log('Permissions found:', permissions.length);
    console.log('Permissions:', permissions);
    
    // Test inserting a permission
    const testRoleId = roles[0]?.id;
    if (testRoleId) {
      console.log('Testing permission insert for role ID:', testRoleId);
      
      // Delete any existing test permissions
      await pool.query('DELETE FROM role_permissions WHERE role_id = ? AND module = ?', [testRoleId, 'test_module']);
      
      // Insert test permission
      await pool.query(
        'INSERT INTO role_permissions (role_id, module, permission) VALUES (?, ?, ?)',
        [testRoleId, 'test_module', 'read']
      );
      console.log('Test permission inserted successfully');
      
      // Clean up
      await pool.query('DELETE FROM role_permissions WHERE role_id = ? AND module = ?', [testRoleId, 'test_module']);
      console.log('Test permission cleaned up');
    }
    
    console.log('All tests passed!');
    process.exit(0);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

testRoles(); 