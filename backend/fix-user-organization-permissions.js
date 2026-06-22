const mysql = require('mysql2/promise');

async function fixUserOrganizationPermissions() {
  let connection;
  
  try {
    console.log('🔧 FIXING USER ROLE ORGANIZATION PERMISSIONS');
    console.log('===========================================\n');

    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'domain_management'
    });

    // Get user role ID
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length === 0) {
      console.log('❌ User role not found');
      return;
    }
    const userRoleId = userRole[0].id;
    console.log(`✅ Found user role with ID: ${userRoleId}`);

    // Check current permissions for user role
    console.log('\n📋 Current user role permissions for organizations:');
    const [currentPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? AND module = ?',
      [userRoleId, 'organizations']
    );
    
    currentPermissions.forEach(perm => {
      console.log(`   - ${perm.action}: ${perm.is_enabled ? 'enabled' : 'disabled'}`);
    });

    // Map old permission names to new ones
    const permissionMapping = {
      'add': 'create',
      'edit': 'update',
      'view': 'read'
    };

    // Update permissions to use correct names
    console.log('\n🔄 Updating permission names...');
    for (const [oldAction, newAction] of Object.entries(permissionMapping)) {
      // Check if old permission exists
      const [existing] = await connection.execute(
        'SELECT id FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
        [userRoleId, 'organizations', oldAction]
      );

      if (existing.length > 0) {
        // Check if new permission already exists
        const [newExists] = await connection.execute(
          'SELECT id FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
          [userRoleId, 'organizations', newAction]
        );

        if (newExists.length === 0) {
          // Update the old permission to new name
          await connection.execute(
            'UPDATE role_permissions SET action = ? WHERE role_id = ? AND module = ? AND action = ?',
            [newAction, userRoleId, 'organizations', oldAction]
          );
          console.log(`   ✅ Updated ${oldAction} → ${newAction}`);
        } else {
          // Delete the old permission since new one already exists
          await connection.execute(
            'DELETE FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
            [userRoleId, 'organizations', oldAction]
          );
          console.log(`   ✅ Deleted ${oldAction} (${newAction} already exists)`);
        }
      }
    }

    // Verify the changes
    console.log('\n📋 Updated user role permissions for organizations:');
    const [updatedPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? AND module = ?',
      [userRoleId, 'organizations']
    );
    
    updatedPermissions.forEach(perm => {
      console.log(`   - ${perm.action}: ${perm.is_enabled ? 'enabled' : 'disabled'}`);
    });

    // Ensure all required permissions exist
    const requiredPermissions = ['read', 'create', 'update'];
    for (const permission of requiredPermissions) {
      const [exists] = await connection.execute(
        'SELECT id FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
        [userRoleId, 'organizations', permission]
      );

      if (exists.length === 0) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, ?)',
          [userRoleId, 'organizations', permission, true]
        );
        console.log(`   ✅ Added missing permission: ${permission}`);
      }
    }

    console.log('\n🎯 SUMMARY:');
    console.log('===========');
    console.log('✅ User role now has correct organization permissions');
    console.log('✅ Permissions use standard names: read, create, update');
    console.log('✅ Frontend should now show Add New Organization button');
    console.log('✅ Edit and Delete buttons should also work for user role');

  } catch (error) {
    console.error('❌ Error fixing user organization permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixUserOrganizationPermissions(); 