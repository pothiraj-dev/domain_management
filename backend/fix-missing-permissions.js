const mysql = require('mysql2/promise');

async function fixMissingPermissions() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔧 FIXING MISSING PERMISSIONS');
    console.log('==============================\n');

    // Get user role ID
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length === 0) {
      console.log('❌ User role not found!');
      return;
    }
    
    const roleId = userRole[0].id;
    console.log(`User role ID: ${roleId}`);

    // Permissions to add
    const missingPermissions = [
      ['dashboard', 'read'],
      ['organizations', 'read'],
      ['domains', 'read'],
      ['tasks', 'read'],
      ['reports', 'read']
    ];

    console.log('Adding missing permissions...\n');

    for (const [module, action] of missingPermissions) {
      // Check if permission already exists
      const [exists] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
        [roleId, module, action]
      );
      
      if (exists.length === 0) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
          [roleId, module, action]
        );
        console.log(`✅ Added ${module}:${action}`);
      } else {
        console.log(`✅ ${module}:${action} already exists`);
      }
    }

    console.log('\n🎉 All missing permissions have been added!');
    console.log('Please restart the backend server and test the application.');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

fixMissingPermissions(); 