const mysql = require('mysql2/promise');

async function checkUserPermissionsDetail() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔍 DETAILED USER PERMISSIONS CHECK');
    console.log('==================================\n');

    // Get user role ID
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length === 0) {
      console.log('❌ User role not found!');
      return;
    }
    
    const roleId = userRole[0].id;
    console.log(`User role ID: ${roleId}`);

    // Get all permissions for user role
    const [permissions] = await connection.execute(
      'SELECT module, action, is_enabled FROM role_permissions WHERE role_id = ? ORDER BY module, action',
      [roleId]
    );

    console.log('\nCurrent permissions for user role:');
    console.log('==================================');
    permissions.forEach(perm => {
      console.log(`✅ ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
    });

    // Check what the middleware expects vs what we have
    console.log('\nPERMISSION MAPPING CHECK:');
    console.log('=========================');
    
    const middlewareExpects = [
      ['users', 'read'],
      ['dashboard', 'read'],
      ['organizations', 'read'],
      ['domains', 'read'],
      ['tasks', 'read'],
      ['reports', 'read']
    ];

    for (const [module, expectedAction] of middlewareExpects) {
      const hasPermission = permissions.some(p => 
        p.module === module && p.action === expectedAction && p.is_enabled === 1
      );
      
      if (hasPermission) {
        console.log(`✅ ${module}:${expectedAction} - FOUND`);
      } else {
        // Check if we have a similar permission
        const similarPerms = permissions.filter(p => 
          p.module === module && p.is_enabled === 1
        );
        
        if (similarPerms.length > 0) {
          console.log(`⚠️  ${module}:${expectedAction} - NOT FOUND, but has: ${similarPerms.map(p => p.action).join(', ')}`);
        } else {
          console.log(`❌ ${module}:${expectedAction} - NOT FOUND`);
        }
      }
    }

    // Check if we need to add missing permissions
    console.log('\nMISSING PERMISSIONS TO ADD:');
    console.log('============================');
    
    for (const [module, expectedAction] of middlewareExpects) {
      const hasPermission = permissions.some(p => 
        p.module === module && p.action === expectedAction && p.is_enabled === 1
      );
      
      if (!hasPermission) {
        console.log(`INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (${roleId}, '${module}', '${expectedAction}', 1);`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await connection.end();
  }
}

checkUserPermissionsDetail(); 