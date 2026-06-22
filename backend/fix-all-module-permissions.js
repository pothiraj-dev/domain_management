const mysql = require('mysql2/promise');

async function fixAllModulePermissions() {
  let connection;
  
  try {
    console.log('🔧 FIXING ALL MODULE PERMISSIONS');
    console.log('================================\n');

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

    // Define the correct permissions for user role for all modules
    const correctUserPermissions = {
      'dashboard': ['read'],
      'organizations': ['read', 'create', 'update'],
      'registrars': ['read', 'create', 'update'],
      'domains': ['read'],
      'tasks': ['read', 'create', 'update'],
      'time_logs': ['read', 'create', 'update'],
      'activity_logs': ['read'],
      'chat': ['read', 'create', 'update'],
      'reports': ['read'],
      'settings': ['read']
    };

    console.log('\n🔄 Updating user role permissions for all modules...');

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

    // Check specifically for each module
    console.log('\n🎯 Module permissions check:');
    const modulesToCheck = ['organizations', 'registrars', 'domains', 'tasks', 'time_logs'];
    
    modulesToCheck.forEach(module => {
      const modulePermissions = permissions[module] || [];
      console.log(`\n${module.toUpperCase()}:`);
      console.log(`   Permissions: [${modulePermissions.join(', ')}]`);
      console.log(`   Has 'create' permission: ${modulePermissions.includes('create')}`);
      console.log(`   Has 'update' permission: ${modulePermissions.includes('update')}`);
      console.log(`   Has 'read' permission: ${modulePermissions.includes('read')}`);
      
      // Check what buttons should show
      if (modulePermissions.includes('create')) {
        console.log(`   ✅ "Add New ${module.charAt(0).toUpperCase() + module.slice(1)}" button should show`);
      }
      if (modulePermissions.includes('update')) {
        console.log(`   ✅ Edit action buttons should show`);
      }
      if (modulePermissions.includes('read')) {
        console.log(`   ✅ View functionality should work`);
      }
    });

    console.log('\n🎯 SUMMARY:');
    console.log('===========');
    console.log('✅ User role permissions have been standardized for all modules');
    console.log('✅ All permissions now use standard names: read, create, update');
    console.log('✅ Organizations: read, create, update permissions');
    console.log('✅ Registrars: read, create, update permissions');
    console.log('✅ Tasks: read, create, update permissions');
    console.log('✅ Time Logs: read, create, update permissions');
    console.log('✅ Frontend should now show Add New buttons and action buttons for all modules');
    console.log('\nNext steps:');
    console.log('1. Log out and log back in as a user');
    console.log('2. Go to Organizations page - should see Add New Organization button');
    console.log('3. Go to Registrars page - should see Add New Registrars button');
    console.log('4. Go to Tasks page - should see Add New Tasks button');
    console.log('5. Check if Edit/Delete action buttons appear on all pages');

  } catch (error) {
    console.error('❌ Error fixing module permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixAllModulePermissions(); 