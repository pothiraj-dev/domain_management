const { pool } = require('./config/database');

async function fixUserRolePermissions() {
  try {
    const connection = await pool.getConnection();
    try {
      // Get the role_id for 'user'
      const [roles] = await connection.query('SELECT id FROM roles WHERE name = ?', ['user']);
      if (roles.length === 0) {
        console.error("Role 'user' not found!");
        return;
      }
      const userRoleId = roles[0].id;
      console.log(`'user' role id:`, userRoleId);

      // Check if permission exists
      const [perms] = await connection.query(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND action = ? LIMIT 1',
        [userRoleId, 'users', 'read']
      );
      if (perms.length === 0) {
        // Insert permission
        await connection.query(
          'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, 1)',
          [userRoleId, 'users', 'read']
        );
        console.log("Added 'users:read' permission to 'user' role.");
      } else if (perms[0].is_enabled !== 1) {
        // Enable permission
        await connection.query(
          'UPDATE role_permissions SET is_enabled = 1 WHERE id = ?',
          [perms[0].id]
        );
        console.log("Enabled 'users:read' permission for 'user' role.");
      } else {
        console.log("'users:read' permission for 'user' role is already enabled.");
      }
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error fixing user role permissions:', error);
  }
}

fixUserRolePermissions(); 