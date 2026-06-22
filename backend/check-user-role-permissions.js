const { pool } = require('./config/database');

async function checkUserRolePermissions() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔍 Checking user role permissions for Manage Permissions functionality...\n');
      
      // Get the role_id for 'user'
      const [roles] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
      if (roles.length === 0) {
        console.error("❌ Role 'user' not found!");
        return;
      }
      const userRoleId = roles[0].id;
      console.log(`📋 'user' role id: ${userRoleId}`);

      // Check current permissions for user role
      console.log('\n📊 Current permissions for user role:');
      const [userPermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ?
        ORDER BY rp.module, rp.action
      `, [userRoleId]);
      
      if (userPermissions.length === 0) {
        console.log('❌ No permissions found for user role!');
      } else {
        userPermissions.forEach(perm => {
          console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
        });
      }

      // Check specifically for roles permissions
      console.log('\n🔐 Checking roles module permissions:');
      const [rolesPermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ? AND rp.module = 'roles'
        ORDER BY rp.action
      `, [userRoleId]);
      
      if (rolesPermissions.length === 0) {
        console.log('❌ No roles permissions found for user role!');
      } else {
        rolesPermissions.forEach(perm => {
          console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
        });
      }

      // Check if roles:manage permission exists and is enabled
      const [managePermission] = await connection.execute(`
        SELECT * FROM role_permissions 
        WHERE role_id = ? AND module = 'roles' AND action = 'manage'
        LIMIT 1
      `, [userRoleId]);

      if (managePermission.length === 0) {
        console.log('\n❌ roles:manage permission not found! Adding it...');
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, 'roles', 'manage', 1)
        `, [userRoleId]);
        console.log('✅ Added roles:manage permission');
      } else if (managePermission[0].is_enabled !== 1) {
        console.log('\n❌ roles:manage permission exists but is disabled! Enabling it...');
        await connection.execute(`
          UPDATE role_permissions SET is_enabled = 1 
          WHERE id = ?
        `, [managePermission[0].id]);
        console.log('✅ Enabled roles:manage permission');
      } else {
        console.log('\n✅ roles:manage permission is already enabled');
      }

      // Check if roles:read permission exists and is enabled
      const [readPermission] = await connection.execute(`
        SELECT * FROM role_permissions 
        WHERE role_id = ? AND module = 'roles' AND action = 'read'
        LIMIT 1
      `, [userRoleId]);

      if (readPermission.length === 0) {
        console.log('\n❌ roles:read permission not found! Adding it...');
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, 'roles', 'read', 1)
        `, [userRoleId]);
        console.log('✅ Added roles:read permission');
      } else if (readPermission[0].is_enabled !== 1) {
        console.log('\n❌ roles:read permission exists but is disabled! Enabling it...');
        await connection.execute(`
          UPDATE role_permissions SET is_enabled = 1 
          WHERE id = ?
        `, [readPermission[0].id]);
        console.log('✅ Enabled roles:read permission');
      } else {
        console.log('\n✅ roles:read permission is already enabled');
      }

      // Verify final state
      console.log('\n📋 Final verification of user role permissions for roles module:');
      const [finalPermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ? AND rp.module = 'roles'
        ORDER BY rp.action
      `, [userRoleId]);
      
      finalPermissions.forEach(perm => {
        console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
      });

      console.log('\n✅ User role permissions check and fix completed!');
      console.log('🎯 The Manage Permissions functionality should now work for users with the user role.');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error checking user role permissions:', error);
  }
}

checkUserRolePermissions(); 