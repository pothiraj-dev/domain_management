const mysql = require('mysql2/promise');

async function fixDomainRegistrarPermissions() {
  let connection;
  
  try {
    console.log('🔧 FIXING DOMAIN & REGISTRAR PERMISSIONS');
    console.log('========================================\n');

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

    // Remove old permissions for domains and registrars
    const oldActions = ['add', 'edit', 'view'];
    for (const module of ['domains', 'registrars']) {
      for (const action of oldActions) {
        await connection.execute(
          'DELETE FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
          [userRoleId, module, action]
        );
        console.log(`   ✅ Removed ${module}:${action}`);
      }
    }

    // Ensure correct permissions exist
    const correctActions = ['read', 'create', 'update'];
    for (const module of ['domains', 'registrars']) {
      for (const action of correctActions) {
        const [exists] = await connection.execute(
          'SELECT id FROM role_permissions WHERE role_id = ? AND module = ? AND action = ?',
          [userRoleId, module, action]
        );
        if (exists.length === 0) {
          await connection.execute(
            'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, ?)',
            [userRoleId, module, action, true]
          );
          console.log(`   ✅ Added ${module}:${action}`);
        }
      }
    }

    // Show final permissions
    for (const module of ['domains', 'registrars']) {
      const [perms] = await connection.execute(
        'SELECT action, is_enabled FROM role_permissions WHERE role_id = ? AND module = ? ORDER BY action',
        [userRoleId, module]
      );
      console.log(`\n${module.toUpperCase()} permissions:`);
      perms.forEach(perm => {
        console.log(`   ${perm.action}: ${perm.is_enabled ? 'enabled' : 'disabled'}`);
      });
    }

    console.log('\n✅ FIX COMPLETE. Now log out and log back in as a user to test.');

  } catch (error) {
    console.error('❌ Error fixing permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixDomainRegistrarPermissions(); 