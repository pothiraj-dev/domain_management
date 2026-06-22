const mysql = require('mysql2/promise');

async function testFinalPermissionsVerification() {
  let connection;
  
  try {
    console.log('🎯 FINAL PERMISSIONS VERIFICATION');
    console.log('=================================\n');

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

    // Test 3: Check each module's permissions and what should show
    console.log('\n3. Module-by-module permission analysis:');
    const modulesToCheck = [
      { name: 'organizations', label: 'Organizations' },
      { name: 'registrars', label: 'Registrars' },
      { name: 'domains', label: 'Domains' },
      { name: 'tasks', label: 'Tasks' },
      { name: 'time_logs', label: 'Time Logs' },
      { name: 'chat', label: 'Chat' }
    ];
    
    let allModulesWorking = true;
    
    modulesToCheck.forEach(module => {
      const modulePermissions = permissions[module.name] || [];
      console.log(`\n${module.label.toUpperCase()}:`);
      console.log(`   Permissions: [${modulePermissions.join(', ')}]`);
      
      const hasCreate = modulePermissions.includes('create');
      const hasUpdate = modulePermissions.includes('update');
      const hasRead = modulePermissions.includes('read');
      
      console.log(`   Has 'create' permission: ${hasCreate ? '✅' : '❌'}`);
      console.log(`   Has 'update' permission: ${hasUpdate ? '✅' : '❌'}`);
      console.log(`   Has 'read' permission: ${hasRead ? '✅' : '❌'}`);
      
      // Check what buttons should show
      if (hasCreate) {
        console.log(`   ✅ "Add New ${module.label}" button should show`);
      } else {
        console.log(`   ❌ "Add New ${module.label}" button will NOT show`);
        allModulesWorking = false;
      }
      
      if (hasUpdate) {
        console.log(`   ✅ Edit action buttons should show`);
      } else {
        console.log(`   ❌ Edit action buttons will NOT show`);
        allModulesWorking = false;
      }
      
      if (hasRead) {
        console.log(`   ✅ View functionality should work`);
      } else {
        console.log(`   ❌ View functionality will NOT work`);
        allModulesWorking = false;
      }
    });

    // Test 4: Check for any permission name mismatches
    console.log('\n4. Checking for permission name consistency...');
    const [allPermissions] = await connection.execute(
      'SELECT DISTINCT action FROM role_permissions ORDER BY action'
    );
    console.log('All permission names in database:', allPermissions.map(p => p.action).join(', '));
    
    const standardPermissions = ['read', 'create', 'update', 'delete', 'export', 'email', 'history', 'manage'];
    const nonStandardPermissions = allPermissions.filter(p => !standardPermissions.includes(p.action));
    
    if (nonStandardPermissions.length > 0) {
      console.log('⚠️  Non-standard permission names found:', nonStandardPermissions.map(p => p.action).join(', '));
    } else {
      console.log('✅ All permission names are standard');
    }

    console.log('\n🎯 FINAL SUMMARY:');
    console.log('==================');
    if (allModulesWorking) {
      console.log('✅ ALL MODULES ARE PROPERLY CONFIGURED');
      console.log('✅ User role has correct permissions for all modules');
      console.log('✅ Frontend should show Add New buttons and action buttons for all modules');
      console.log('\n🎉 READY FOR TESTING:');
      console.log('1. Log out and log back in as a user (raj@webindia.com)');
      console.log('2. Go to Organizations page - should see Add New Organization button');
      console.log('3. Go to Registrars page - should see Add New Registrars button');
      console.log('4. Go to Tasks page - should see Add New Tasks button');
      console.log('5. Go to Time Logs page - should see Add New Time Logs button');
      console.log('6. Check if Edit/Delete action buttons appear on all pages');
      console.log('\nIf buttons are still not showing:');
      console.log('- Clear browser cache and refresh');
      console.log('- Check browser console for errors');
      console.log('- Ensure backend server is running');
    } else {
      console.log('❌ SOME MODULES HAVE ISSUES');
      console.log('❌ Check the permission analysis above for details');
    }

  } catch (error) {
    console.error('❌ Error in final verification:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testFinalPermissionsVerification(); 