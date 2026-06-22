const mysql = require('mysql2/promise');

async function debugPermissionsIssue() {
  let connection;
  
  try {
    console.log('🔍 DEBUGGING PERMISSIONS ISSUE');
    console.log('==============================\n');

    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'domain_management'
    });

    // Test 1: Check user with ID 6
    console.log('1. Checking user with ID 6...');
    const [users] = await connection.execute('SELECT id, name, email, role FROM users WHERE id = 6');
    
    if (users.length === 0) {
      console.log('❌ User with ID 6 not found');
      return;
    }
    
    const user = users[0];
    console.log(`✅ Found user: ${user.name} (${user.email}) with role: ${user.role}`);

    // Test 2: Check what permissions are actually in the database
    console.log('\n2. Checking actual database permissions...');
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length === 0) {
      console.log('❌ User role not found');
      return;
    }
    const userRoleId = userRole[0].id;
    
    const [dbPermissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
      [userRoleId]
    );
    
    console.log('Database permissions for user role:');
    const moduleGroups = {};
    dbPermissions.forEach(perm => {
      if (!moduleGroups[perm.module]) {
        moduleGroups[perm.module] = [];
      }
      moduleGroups[perm.module].push(`${perm.action}(${perm.is_enabled ? 'enabled' : 'disabled'})`);
    });
    
    Object.entries(moduleGroups).forEach(([module, actions]) => {
      console.log(`   ${module}: ${actions.join(', ')}`);
    });

    // Test 3: Simulate what the API would return
    console.log('\n3. Simulating API response...');
    const [apiPermissions] = await connection.execute(`
      SELECT rp.module, rp.action as permission 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = ? AND rp.is_enabled = 1
      ORDER BY rp.module, rp.action
    `, ['user']);

    const apiResponse = {};
    apiPermissions.forEach(row => {
      if (!apiResponse[row.module]) {
        apiResponse[row.module] = [];
      }
      apiResponse[row.module].push(row.permission);
    });

    console.log('API would return:');
    Object.entries(apiResponse).forEach(([module, perms]) => {
      console.log(`   ${module}: [${perms.join(', ')}]`);
    });

    // Test 4: Check specific modules that are not working
    console.log('\n4. Checking specific modules...');
    const problemModules = ['domains', 'tasks', 'time_logs', 'registrars'];
    
    problemModules.forEach(module => {
      const modulePermissions = apiResponse[module] || [];
      console.log(`\n${module.toUpperCase()}:`);
      console.log(`   API permissions: [${modulePermissions.join(', ')}]`);
      console.log(`   Has 'create': ${modulePermissions.includes('create')}`);
      console.log(`   Has 'update': ${modulePermissions.includes('update')}`);
      console.log(`   Has 'read': ${modulePermissions.includes('read')}`);
      
      if (modulePermissions.includes('create')) {
        console.log(`   ✅ Should show "Add New ${module}" button`);
      } else {
        console.log(`   ❌ Will NOT show "Add New ${module}" button`);
      }
      
      if (modulePermissions.includes('update')) {
        console.log(`   ✅ Should show Edit buttons`);
      } else {
        console.log(`   ❌ Will NOT show Edit buttons`);
      }
    });

    // Test 5: Check if there are any permission name mismatches
    console.log('\n5. Checking for permission name issues...');
    const [allActions] = await connection.execute(
      'SELECT DISTINCT action FROM role_permissions ORDER BY action'
    );
    console.log('All permission actions in database:', allActions.map(a => a.action).join(', '));

    // Test 6: Check if the user role has the correct permissions
    console.log('\n6. Verifying user role permissions...');
    const expectedPermissions = {
      'domains': ['read', 'create', 'update'],
      'tasks': ['read', 'create', 'update'],
      'time_logs': ['read', 'create', 'update'],
      'registrars': ['read', 'create', 'update']
    };

    let hasIssues = false;
    Object.entries(expectedPermissions).forEach(([module, expected]) => {
      const actual = apiResponse[module] || [];
      console.log(`\n${module}:`);
      console.log(`   Expected: [${expected.join(', ')}]`);
      console.log(`   Actual:   [${actual.join(', ')}]`);
      
      const missing = expected.filter(perm => !actual.includes(perm));
      if (missing.length > 0) {
        console.log(`   ❌ Missing: [${missing.join(', ')}]`);
        hasIssues = true;
      } else {
        console.log(`   ✅ All permissions present`);
      }
    });

    console.log('\n🎯 DIAGNOSIS:');
    console.log('=============');
    if (hasIssues) {
      console.log('❌ PERMISSIONS ARE MISSING');
      console.log('The user role is missing some required permissions.');
      console.log('This needs to be fixed in the database.');
    } else {
      console.log('✅ PERMISSIONS LOOK CORRECT');
      console.log('If buttons are still not showing, the issue is likely:');
      console.log('1. Frontend not fetching permissions from API');
      console.log('2. Frontend using cached/default permissions');
      console.log('3. Browser cache issues');
      console.log('4. Frontend permission check logic issue');
    }

  } catch (error) {
    console.error('❌ Error debugging permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

debugPermissionsIssue(); 