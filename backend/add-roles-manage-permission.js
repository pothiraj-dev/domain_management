const { pool } = require('./config/database');

async function addRolesManagePermission() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔧 Adding roles:manage permission to user role...');
      
      // Get the role_id for 'user'
      const [roles] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
      if (roles.length === 0) {
        console.error("Role 'user' not found!");
        return;
      }
      const userRoleId = roles[0].id;
      console.log(`'user' role id: ${userRoleId}`);

      // Check if roles:manage permission already exists
      const [existingPerm] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? LIMIT 1',
        [userRoleId, 'roles', 'manage']
      );
      
      if (existingPerm.length === 0) {
        // Insert roles:manage permission
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
          [userRoleId, 'roles', 'manage']
        );
        console.log("✅ Added 'roles:manage' permission to 'user' role.");
      } else if (existingPerm[0].is_enabled !== 1) {
        // Enable permission
        await connection.execute(
          'UPDATE role_permissions SET is_enabled = 1 WHERE id = ?',
          [existingPerm[0].id]
        );
        console.log("✅ Enabled 'roles:manage' permission for 'user' role.");
      } else {
        console.log("✅ 'roles:manage' permission for 'user' role is already enabled.");
      }

      // Also add roles:read permission if not exists
      const [readPerm] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? LIMIT 1',
        [userRoleId, 'roles', 'read']
      );
      
      if (readPerm.length === 0) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
          [userRoleId, 'roles', 'read']
        );
        console.log("✅ Added 'roles:read' permission to 'user' role.");
      }

      // Verify the permissions
      console.log('\n📋 Verifying user role permissions for roles module:');
      const [userRolePermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ? AND rp.module = 'roles'
        ORDER BY rp.action
      `, [userRoleId]);
      
      userRolePermissions.forEach(perm => {
        console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
      });
      
      console.log('\n✅ Roles permissions added successfully!');
      console.log('Now users with the user role can manage role permissions.');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error adding roles manage permission:', error);
  }
}

addRolesManagePermission(); 