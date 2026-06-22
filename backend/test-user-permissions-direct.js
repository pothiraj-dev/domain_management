const mysql = require('mysql2/promise');

async function testUserPermissionsDirect() {
  let connection;
  
  try {
    console.log('🧪 TESTING USER PERMISSIONS DIRECTLY');
    console.log('====================================\n');

    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'domain_management'
    });

    // Test 1: Check user with ID 6 (raj@webindia.com)
    console.log('1. Checking user with ID 6...');
    const [users] = await connection.execute('SELECT id, name, email, role FROM users WHERE id = 6');
    
    if (users.length === 0) {
      console.log('❌ User with ID 6 not found');
      return;
    }
    
    const user = users[0];
    console.log(`✅ Found user: ${user.name} (${user.email}) with role: ${user.role}`);

    // Test 2: Get permissions for this user's role
    console.log('\n2. Getting permissions for user role...');
    const [permissionRows] = await connection.execute(`
      SELECT rp.module, rp.action as permission 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = ? AND rp.is_enabled = 1
      ORDER BY rp.module, rp.action
    `, [user.role]);

    // Group permissions by module (like the API does)
    const permissions = {};
    permissionRows.forEach(row => {
      if (!permissions[row.module]) {
        permissions[row.module] = [];
      }
      permissions[row.module].push(row.permission);
    });

    console.log('API would return these permissions:');
    Object.entries(permissions).forEach(([module, perms]) => {
      console.log(`   ${module}: [${perms.join(', ')}]`);
    });

    // Test 3: Check specifically for organizations
    console.log('\n3. Organizations permissions check:');
    const orgPermissions = permissions.organizations || [];
    console.log(`Organizations permissions: [${orgPermissions.join(', ')}]`);
    console.log(`Has 'create' permission: ${orgPermissions.includes('create')}`);
    console.log(`Has 'update' permission: ${orgPermissions.includes('update')}`);
    console.log(`Has 'read' permission: ${orgPermissions.includes('read')}`);

    // Test 4: Check what the frontend expects
    console.log('\n4. Frontend permission check simulation:');
    const frontendPermissions = {
      organizations: orgPermissions
    };
    
    // Simulate PermissionGuard check
    const hasCreatePermission = frontendPermissions.organizations && 
                               frontendPermissions.organizations.includes('create');
    const hasUpdatePermission = frontendPermissions.organizations && 
                               frontendPermissions.organizations.includes('update');
    const hasReadPermission = frontendPermissions.organizations && 
                             frontendPermissions.organizations.includes('read');
    
    console.log('Frontend permission checks:');
    console.log(`   CreateGuard (create): ${hasCreatePermission ? '✅ SHOW' : '❌ HIDE'}`);
    console.log(`   UpdateGuard (update): ${hasUpdatePermission ? '✅ SHOW' : '❌ HIDE'}`);
    console.log(`   ReadGuard (read): ${hasReadPermission ? '✅ SHOW' : '❌ HIDE'}`);

    console.log('\n🎯 SUMMARY:');
    console.log('===========');
    if (hasCreatePermission && hasUpdatePermission && hasReadPermission) {
      console.log('✅ All permissions are correctly set');
      console.log('✅ Frontend should show Add New Organization button');
      console.log('✅ Frontend should show Edit/Delete action buttons');
      console.log('\nIf buttons are still not showing, the issue is:');
      console.log('1. Frontend not fetching permissions from API');
      console.log('2. Frontend using default permissions instead of API permissions');
      console.log('3. Browser cache - try refreshing the page');
    } else {
      console.log('❌ Some permissions are missing');
      console.log('❌ Frontend buttons will not show');
    }

  } catch (error) {
    console.error('❌ Error testing user permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testUserPermissionsDirect(); 