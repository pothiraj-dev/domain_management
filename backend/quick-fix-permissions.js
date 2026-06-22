const mysql = require('mysql2/promise');

async function quickFix() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔍 Checking current permissions...');
    
    // Check what roles exist
    const [roles] = await connection.execute('SELECT * FROM roles');
    console.log('Roles found:', roles);
    
    // Check what permissions exist for user role
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length === 0) {
      console.log('❌ User role not found!');
      return;
    }
    
    const roleId = userRole[0].id;
    console.log('User role ID:', roleId);
    
    const [permissions] = await connection.execute(
      'SELECT * FROM role_permissions WHERE role_id = ?',
      [roleId]
    );
    console.log('Current permissions for user role:', permissions);
    
    // Add missing permissions
    const missingPermissions = [
      ['users', 'read'],
      ['dashboard', 'read'],
      ['organizations', 'read'],
      ['domains', 'read'],
      ['tasks', 'read'],
      ['reports', 'read']
    ];
    
    for (const [module, permission] of missingPermissions) {
      const [exists] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND permission = ?',
        [roleId, module, permission]
      );
      
      if (exists.length === 0) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, permission) VALUES (?, ?, ?)',
          [roleId, module, permission]
        );
        console.log(`✅ Added ${module}:${permission}`);
      } else {
        console.log(`✅ ${module}:${permission} already exists`);
      }
    }
    
    console.log('\n🎉 Permissions fixed! Please restart the backend server.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

quickFix(); 