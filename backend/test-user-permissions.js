const { pool } = require('./config/database');

async function testUserPermissions() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('Testing user permissions...');
      
      // Get the user with ID 6 (raj@webindia.com)
      const [users] = await connection.query(`
        SELECT id, name, email, role, status 
        FROM users 
        WHERE id = 6
      `);
      
      if (users.length === 0) {
        console.log('User not found');
        return;
      }
      
      const user = users[0];
      console.log('User:', user);
      
      // Get role permissions
      const [rolePermissions] = await connection.query(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        JOIN roles r ON rp.role_id = r.id 
        WHERE r.name = ? AND rp.is_enabled = 1
      `, [user.role]);
      
      console.log('\nRole permissions for', user.role + ':');
      rolePermissions.forEach(perm => {
        console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
      });
      
      // Check if users module has read permission
      const hasUsersRead = rolePermissions.some(p => p.module === 'users' && p.action === 'read');
      console.log('\nHas users:read permission:', hasUsersRead);
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error testing user permissions:', error);
  }
}

testUserPermissions(); 