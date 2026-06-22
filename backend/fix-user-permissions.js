const { pool } = require('./config/database');

async function fixUserPermissions() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔧 Fixing user role permissions for Manage Permissions functionality...\n');
      
      // Get the role_id for 'user'
      const [roles] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
      if (roles.length === 0) {
        console.error("❌ Role 'user' not found!");
        return;
      }
      const userRoleId = roles[0].id;
      console.log(`📋 'user' role id: ${userRoleId}`);

      // Add roles:manage permission to user role if it doesn't exist
      const [manageResult] = await connection.execute(`
        INSERT INTO role_permissions (role_id, module, action, is_enabled) 
        SELECT ?, 'roles', 'manage', 1 
        WHERE NOT EXISTS (
            SELECT 1 FROM role_permissions rp 
            WHERE rp.role_id = ? AND rp.module = 'roles' AND rp.action = 'manage'
        )
      `, [userRoleId, userRoleId]);
      
      if (manageResult.affectedRows > 0) {
        console.log('✅ Added roles:manage permission');
      } else {
        console.log('ℹ️ roles:manage permission already exists');
      }

      // Add roles:read permission to user role if it doesn't exist
      const [readResult] = await connection.execute(`
        INSERT INTO role_permissions (role_id, module, action, is_enabled) 
        SELECT ?, 'roles', 'read', 1 
        WHERE NOT EXISTS (
            SELECT 1 FROM role_permissions rp 
            WHERE rp.role_id = ? AND rp.module = 'roles' AND rp.action = 'read'
        )
      `, [userRoleId, userRoleId]);
      
      if (readResult.affectedRows > 0) {
        console.log('✅ Added roles:read permission');
      } else {
        console.log('ℹ️ roles:read permission already exists');
      }

      // Enable roles:manage permission if it exists but is disabled
      const [enableManageResult] = await connection.execute(`
        UPDATE role_permissions 
        SET is_enabled = 1
        WHERE role_id = ? AND module = 'roles' AND action = 'manage' AND is_enabled = 0
      `, [userRoleId]);
      
      if (enableManageResult.affectedRows > 0) {
        console.log('✅ Enabled roles:manage permission');
      }

      // Enable roles:read permission if it exists but is disabled
      const [enableReadResult] = await connection.execute(`
        UPDATE role_permissions 
        SET is_enabled = 1
        WHERE role_id = ? AND module = 'roles' AND action = 'read' AND is_enabled = 0
      `, [userRoleId]);
      
      if (enableReadResult.affectedRows > 0) {
        console.log('✅ Enabled roles:read permission');
      }

      // Verify final state
      console.log('\n📋 Final verification of user role permissions for roles module:');
      const [finalPermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ? AND rp.module = 'roles'
        ORDER BY rp.action
      `, [userRoleId]);
      
      if (finalPermissions.length === 0) {
        console.log('❌ No roles permissions found!');
      } else {
        finalPermissions.forEach(perm => {
          console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
        });
      }

      console.log('\n✅ User role permissions fixed successfully!');
      console.log('🎯 The Manage Permissions functionality should now work for users with the user role.');
      console.log('🔄 Please log out and log back in to refresh your permissions.');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error fixing user permissions:', error);
  }
}

fixUserPermissions(); 