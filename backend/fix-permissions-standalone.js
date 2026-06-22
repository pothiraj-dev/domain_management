const mysql = require('mysql2/promise');

async function fixUserPermissions() {
  let connection;
  
  try {
    // Create connection directly
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'domain_management'
    });

    console.log('Connected to database');

    // Get the role_id for 'user'
    const [roles] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (roles.length === 0) {
      console.error("Role 'user' not found!");
      return;
    }
    const userRoleId = roles[0].id;
    console.log(`'user' role id: ${userRoleId}`);

    // Check if permission exists
    const [perms] = await connection.execute(
      'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? LIMIT 1',
      [userRoleId, 'users', 'read']
    );
    
    if (perms.length === 0) {
      // Insert permission
      await connection.execute(
        'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
        [userRoleId, 'users', 'read']
      );
      console.log("✅ Added 'users:read' permission to 'user' role.");
    } else if (perms[0].is_enabled !== 1) {
      // Enable permission
      await connection.execute(
        'UPDATE role_permissions SET is_enabled = 1 WHERE id = ?',
        [perms[0].id]
      );
      console.log("✅ Enabled 'users:read' permission for 'user' role.");
    } else {
      console.log("✅ 'users:read' permission for 'user' role is already enabled.");
    }

    // Also add other common permissions that might be missing
    const commonPermissions = [
      ['dashboard', 'read'],
      ['organizations', 'read'],
      ['domains', 'read'],
      ['tasks', 'read'],
      ['reports', 'read']
    ];

    for (const [module, action] of commonPermissions) {
      const [existingPerm] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? LIMIT 1',
        [userRoleId, module, action]
      );
      
      if (existingPerm.length === 0) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
          [userRoleId, module, action]
        );
        console.log(`✅ Added '${module}:${action}' permission to 'user' role.`);
      }
    }

    console.log('\n🎉 User permissions fixed successfully!');
    console.log('Please log out and log in again to refresh permissions.');

  } catch (error) {
    console.error('❌ Error fixing user permissions:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixUserPermissions(); 