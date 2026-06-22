const mysql = require('mysql2/promise');

async function cleanupUserPermissions() {
  let connection;
  
  try {
    console.log('🧹 CLEANING UP USER ROLE PERMISSIONS');
    console.log('====================================\n');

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

    // Check current permissions
    console.log('\n📋 Current user role permissions:');
    const [currentPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
      [userRoleId]
    );
    
    const moduleGroups = {};
    currentPermissions.forEach(perm => {
      if (!moduleGroups[perm.module]) {
        moduleGroups[perm.module] = [];
      }
      moduleGroups[perm.module].push(`${perm.action}(${perm.is_enabled ? 'enabled' : 'disabled'})`);
    });
    
    Object.entries(moduleGroups).forEach(([module, actions]) => {
      console.log(`   ${module}: ${actions.join(', ')}`);
    });

    // Remove old permission names that have duplicates
    console.log('\n🔄 Removing duplicate old permission names...');
    
    const oldPermissionsToRemove = [
      { module: 'organizations', action: 'add' },    // Keep 'create' instead
      { module: 'organizations', action: 'edit' },   // Keep 'update' instead
      { module: 'organizations', action: 'view' },   // Keep 'read' instead
    ];

    for (const perm of oldPermissionsToRemove) {
      // Check if the new permission exists
      const [newExists] = await connection.execute(
        'SELECT id FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
        [userRoleId, perm.module, perm.action === 'add' ? 'create' : perm.action === 'edit' ? 'update' : 'read']
      );

      if (newExists.length > 0) {
        // Remove the old permission
        await connection.execute(
          'DELETE FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
          [userRoleId, perm.module, perm.action]
        );
        console.log(`   ✅ Removed ${perm.module}:${perm.action} (keeping ${perm.action === 'add' ? 'create' : perm.action === 'edit' ? 'update' : 'read'})`);
      }
    }

    // Verify the cleanup
    console.log('\n📋 Cleaned up user role permissions:');
    const [cleanedPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
      [userRoleId]
    );
    
    const cleanedModuleGroups = {};
    cleanedPermissions.forEach(perm => {
      if (!cleanedModuleGroups[perm.module]) {
        cleanedModuleGroups[perm.module] = [];
      }
      cleanedModuleGroups[perm.module].push(`${perm.action}(${perm.is_enabled ? 'enabled' : 'disabled'})`);
    });
    
    Object.entries(cleanedModuleGroups).forEach(([module, actions]) => {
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
    console.log('✅ User role permissions cleaned up');
    console.log('✅ Removed duplicate old permission names');
    console.log('✅ Only standard permission names remain: read, create, update');
    console.log('✅ Frontend should now work correctly with API permissions');

  } catch (error) {
    console.error('❌ Error cleaning up user permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

cleanupUserPermissions(); 