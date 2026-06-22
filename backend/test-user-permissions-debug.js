const mysql = require('mysql2/promise');

async function testUserPermissionsDebug() {
  let connection;
  
  try {
    console.log('🔍 DEBUGGING USER PERMISSIONS');
    console.log('=============================\n');

    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'domain_management'
    });

    // Test 1: Check all users and their roles
    console.log('1. Checking all users and their roles...');
    const [users] = await connection.execute('SELECT id, name, email, role FROM users ORDER BY id');
    console.log(`Found ${users.length} users:`);
    users.forEach(user => {
      console.log(`   - ID: ${user.id}, Name: ${user.name}, Email: ${user.email}, Role: ${user.role}`);
    });

    // Test 2: Check user role permissions specifically
    console.log('\n2. Checking user role permissions...');
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length > 0) {
      const userRoleId = userRole[0].id;
      const [userPermissions] = await connection.execute(
        'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
        [userRoleId]
      );
      
      console.log(`User role (ID: ${userRoleId}) permissions:`);
      const moduleGroups = {};
      userPermissions.forEach(perm => {
        if (!moduleGroups[perm.module]) {
          moduleGroups[perm.module] = [];
        }
        moduleGroups[perm.module].push(`${perm.action}(${perm.is_enabled ? 'enabled' : 'disabled'})`);
      });
      
      Object.entries(moduleGroups).forEach(([module, actions]) => {
        console.log(`   ${module}: ${actions.join(', ')}`);
      });
    }

    // Test 3: Check what the API endpoint would return
    console.log('\n3. Simulating API endpoint response...');
    if (users.length > 0) {
      const testUser = users[0]; // Use first user
      console.log(`Testing for user: ${testUser.name} (${testUser.role})`);
      
      const [permissionRows] = await connection.execute(`
        SELECT rp.module, rp.action as permission 
        FROM role_permissions rp 
        JOIN roles r ON rp.role_id = r.id 
        WHERE r.name = ? AND rp.is_enabled = 1
        ORDER BY rp.module, rp.action
      `, [testUser.role]);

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

      // Check specifically for organizations
      console.log('\n4. Organizations permissions check:');
      const orgPermissions = permissions.organizations || [];
      console.log(`Organizations permissions: [${orgPermissions.join(', ')}]`);
      console.log(`Has 'create' permission: ${orgPermissions.includes('create')}`);
      console.log(`Has 'update' permission: ${orgPermissions.includes('update')}`);
      console.log(`Has 'read' permission: ${orgPermissions.includes('read')}`);
    }

    // Test 4: Check if there are any permission name mismatches
    console.log('\n5. Checking for permission name mismatches...');
    const [allPermissions] = await connection.execute(
      'SELECT DISTINCT action FROM role_permissions ORDER BY action'
    );
    console.log('All permission names in database:', allPermissions.map(p => p.action).join(', '));

    console.log('\n🎯 DIAGNOSIS:');
    console.log('=============');
    console.log('If organizations permissions show create, update, read as enabled,');
    console.log('but frontend buttons are not showing, the issue is likely:');
    console.log('1. Frontend not fetching permissions from API');
    console.log('2. Frontend using default permissions instead of API permissions');
    console.log('3. Permission names mismatch between frontend and backend');

  } catch (error) {
    console.error('❌ Error debugging user permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testUserPermissionsDebug(); 