const mysql = require('mysql2/promise');

async function testFinalPermissions() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🎯 FINAL PERMISSIONS TEST');
    console.log('==========================\n');

    // Get user role ID
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    const roleId = userRole[0].id;

    // Check all required permissions
    const requiredPermissions = [
      ['users', 'read'],
      ['dashboard', 'read'],
      ['organizations', 'read'],
      ['domains', 'read'],
      ['tasks', 'read'],
      ['reports', 'read']
    ];

    console.log('Checking required permissions for user role:');
    console.log('============================================');

    let allGood = true;
    for (const [module, action] of requiredPermissions) {
      const [perm] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? AND is_enabled = 1',
        [roleId, module, action]
      );
      
      if (perm.length > 0) {
        console.log(`✅ ${module}:${action} - OK`);
      } else {
        console.log(`❌ ${module}:${action} - MISSING`);
        allGood = false;
      }
    }

    console.log('\n' + '='.repeat(50));
    if (allGood) {
      console.log('🎉 ALL PERMISSIONS ARE CORRECT!');
      console.log('The login session timeout issue should now be resolved.');
      console.log('\nNext steps:');
      console.log('1. Log out of the frontend');
      console.log('2. Log back in as the user');
      console.log('3. The dashboard should load without 403 errors');
    } else {
      console.log('❌ SOME PERMISSIONS ARE STILL MISSING');
      console.log('Please run the fix script again.');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

testFinalPermissions(); 