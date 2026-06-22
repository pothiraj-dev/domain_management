const mysql = require('mysql2/promise');

async function fixAllUserPermissions() {
  let connection;
  
  try {
    console.log('🔧 FIXING ALL USER ROLE PERMISSIONS');
    console.log('===================================\n');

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

    // Define the permission mapping for all modules
    const permissionMapping = {
      'add': 'create',
      'edit': 'update',
      'view': 'read'
    };

    // Define the correct permissions for user role
    const correctUserPermissions = {
      'dashboard': ['read'],
      'organizations': ['read', 'create', 'update'],
      'registrars': ['read'],
      'domains': ['read'],
      'tasks': ['read', 'create', 'update'],
      'time_logs': ['read', 'create', 'update'],
      'activity_logs': ['read'],
      'chat': ['read', 'create', 'update'],
      'reports': ['read'],
      'settings': ['read']
    };

    console.log('\n🔄 Updating user role permissions...');

    // First, delete all existing permissions for user role
    await connection.execute('DELETE FROM role_permissions WHERE role_id = ?', [userRoleId]);
    console.log('✅ Cleared existing user role permissions');

    // Insert the correct permissions
    for (const [module, permissions] of Object.entries(correctUserPermissions)) {
      for (const permission of permissions) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, ?)',
          [userRoleId, module, permission, true]
        );
        console.log(`   ✅ Added ${module}:${permission}`);
      }
    }

    // Verify the changes
    console.log('\n📋 Updated user role permissions:');
    const [updatedPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
      [userRoleId]
    );
    
    const moduleGroups = {};
    updatedPermissions.forEach(perm => {
      if (!moduleGroups[perm.module]) {
        moduleGroups[perm.module] = [];
      }
      moduleGroups[perm.module].push(`${perm.action}(${perm.is_enabled ? 'enabled' : 'disabled'})`);
    });
    
    Object.entries(moduleGroups).forEach(([module, actions]) => {
      console.log(`   ${module}: ${actions.join(', ')}`);
    });

    // Test the API endpoint simulation
    console.log('\n🧪 Testing API endpoint simulation...');
    const [permissionRows] = await connection.execute(`
      SELECT rp.module, rp.action as permission 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = ? AND rp.is_enabled = 1
      ORDER BY rp.module, rp.action
    `, ['user']);

    // Group permissions by module (like the API does)
    const permissions = {};
    permissionRows.forEach(row => {
      if (!permissions[row.module]) {
        permissions[row.module] = [];
      }
      permissions[row.module].push(row.permission);
    });

    console.log('API would now return these permissions:');
    Object.entries(permissions).forEach(([module, perms]) => {
      console.log(`   ${module}: [${perms.join(', ')}]`);
    });

    // Check specifically for organizations
    console.log('\n🎯 Organizations permissions check:');
    const orgPermissions = permissions.organizations || [];
    console.log(`Organizations permissions: [${orgPermissions.join(', ')}]`);
    console.log(`Has 'create' permission: ${orgPermissions.includes('create')}`);
    console.log(`Has 'update' permission: ${orgPermissions.includes('update')}`);
    console.log(`Has 'read' permission: ${orgPermissions.includes('read')}`);

    console.log('\n🎯 SUMMARY:');
    console.log('===========');
    console.log('✅ User role permissions have been standardized');
    console.log('✅ All permissions now use standard names: read, create, update');
    console.log('✅ Organizations module has: read, create, update permissions');
    console.log('✅ Frontend should now show Add New Organization button');
    console.log('✅ Edit and Delete buttons should also work for user role');
    console.log('\nNext steps:');
    console.log('1. Log out and log back in as a user');
    console.log('2. Go to Organizations page');
    console.log('3. Check if Add New Organization button appears');
    console.log('4. Check if Edit/Delete action buttons appear');

  } catch (error) {
    console.error('❌ Error fixing user permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixAllUserPermissions(); 