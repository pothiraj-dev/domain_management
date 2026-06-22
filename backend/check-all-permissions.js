const mysql = require('mysql2/promise');

async function checkAllPermissions() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('🔍 COMPREHENSIVE PERMISSION CHECK');
    console.log('=====================================\n');

    // 1. Check database tables
    console.log('1. DATABASE TABLES:');
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('Tables found:', tables.map(t => Object.values(t)[0]));
    console.log('');

    // 2. Check roles
    console.log('2. ROLES:');
    const [roles] = await connection.execute('SELECT * FROM roles');
    console.log('Roles:', roles);
    console.log('');

    // 3. Check role_permissions table structure
    console.log('3. ROLE_PERMISSIONS TABLE STRUCTURE:');
    const [columns] = await connection.execute('DESCRIBE role_permissions');
    console.log('Columns:', columns.map(c => c.Field));
    console.log('');

    // 4. Check all permissions for each role
    console.log('4. PERMISSIONS BY ROLE:');
    for (const role of roles) {
      console.log(`\nRole: ${role.name} (ID: ${role.id})`);
      const [permissions] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ?',
        [role.id]
      );
      console.log('Permissions:', permissions);
    }
    console.log('');

    // 5. Check users and their roles
    console.log('5. USERS AND ROLES:');
    const [users] = await connection.execute('SELECT id, name, email, role, status FROM users');
    console.log('Users:', users);
    console.log('');

    // 6. Check if backend server is running
    console.log('6. BACKEND SERVER STATUS:');
    const { exec } = require('child_process');
    exec('netstat -an | findstr :5000', (error, stdout, stderr) => {
      if (stdout) {
        console.log('✅ Backend server is running on port 5000');
        console.log('Port status:', stdout.trim());
      } else {
        console.log('❌ Backend server is NOT running on port 5000');
      }
    });

    // 7. Check specific permission issues
    console.log('\n7. SPECIFIC PERMISSION CHECKS:');
    
    // Check if user role has users:read permission
    const [userRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['user']);
    if (userRole.length > 0) {
      const [userPerms] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND permission = ?',
        [userRole[0].id, 'users', 'read']
      );
      console.log('User role has users:read permission:', userPerms.length > 0);
    }

    // Check if admin role has all necessary permissions
    const [adminRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', ['admin']);
    if (adminRole.length > 0) {
      const [adminPerms] = await connection.execute(
        'SELECT * FROM role_permissions WHERE role_id = ?',
        [adminRole[0].id]
      );
      console.log('Admin role permissions count:', adminPerms.length);
    }

    console.log('\n8. RECOMMENDED FIXES:');
    console.log('=====================');
    
    // Check what permissions are missing for user role
    if (userRole.length > 0) {
      const requiredPermissions = [
        ['users', 'read'],
        ['dashboard', 'read'],
        ['organizations', 'read'],
        ['domains', 'read'],
        ['tasks', 'read'],
        ['reports', 'read']
      ];

      console.log('\nMissing permissions for user role:');
      for (const [module, permission] of requiredPermissions) {
        const [exists] = await connection.execute(
          'SELECT * FROM role_permissions WHERE role_id = ? AND module = ? AND permission = ?',
          [userRole[0].id, module, permission]
        );
        if (exists.length === 0) {
          console.log(`❌ Missing: ${module}:${permission}`);
        } else {
          console.log(`✅ Has: ${module}:${permission}`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Error during check:', error);
  } finally {
    await connection.end();
  }
}

checkAllPermissions(); 