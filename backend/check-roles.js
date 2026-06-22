const mysql = require('mysql2/promise');
const config = require('./config/database');

async function checkRoles() {
  let connection;
  
  try {
    console.log('🔍 Checking Roles in Database\n');
    
    connection = await mysql.createConnection(config);
    console.log('✅ Database connection established successfully');

    // Check roles table
    const [roles] = await connection.execute(`
      SELECT id, name, description, created_at 
      FROM roles 
      ORDER BY id
    `);

    console.log(`📊 Found ${roles.length} roles in database:`);
    console.log('─'.repeat(80));
    
    if (roles.length === 0) {
      console.log('No roles found in database');
    } else {
      roles.forEach(role => {
        console.log(`ID: ${role.id} | Name: ${role.name} | Description: ${role.description} | Created: ${role.created_at}`);
      });
    }

    // Check role_permissions table
    console.log('\n🔐 Role Permissions:');
    console.log('─'.repeat(80));
    
    const [rolePermissions] = await connection.execute(`
      SELECT rp.id, r.name as role_name, p.name as permission_name, p.description as permission_description
      FROM role_permissions rp
      JOIN roles r ON rp.role_id = r.id
      JOIN permissions p ON rp.permission_id = p.id
      ORDER BY r.name, p.name
    `);

    if (rolePermissions.length === 0) {
      console.log('No role permissions found');
    } else {
      const permissionsByRole = {};
      rolePermissions.forEach(rp => {
        if (!permissionsByRole[rp.role_name]) {
          permissionsByRole[rp.role_name] = [];
        }
        permissionsByRole[rp.role_name].push(rp.permission_name);
      });

      Object.keys(permissionsByRole).forEach(roleName => {
        console.log(`${roleName}: ${permissionsByRole[roleName].join(', ')}`);
      });
    }

    // Check permissions table
    console.log('\n📋 Available Permissions:');
    console.log('─'.repeat(80));
    
    const [permissions] = await connection.execute(`
      SELECT id, name, description 
      FROM permissions 
      ORDER BY name
    `);

    if (permissions.length === 0) {
      console.log('No permissions found');
    } else {
      permissions.forEach(permission => {
        console.log(`${permission.name}: ${permission.description}`);
      });
    }

    console.log('\n🎉 Role check completed!');

  } catch (error) {
    console.error('❌ Error checking roles:', error.message);
    if (error.sqlMessage) {
      console.error('SQL Error:', error.sqlMessage);
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkRoles(); 