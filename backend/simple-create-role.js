const mysql = require('mysql2/promise');

async function createRole() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'domain_management'
  });

  try {
    console.log('Creating custom role...');
    
    // Create new role
    const [roleResult] = await connection.execute(`
      INSERT INTO roles (name, description, is_active, created_at, updated_at) 
      VALUES ('custom_manager', 'Custom role with full access to organizations, domains, registrars', 1, NOW(), NOW())
    `);
    
    const roleId = roleResult.insertId;
    console.log(`Created role with ID: ${roleId}`);

    // Add permissions
    const permissions = [
      ['dashboard', 'read'],
      ['organizations', 'read'], ['organizations', 'create'], ['organizations', 'update'], ['organizations', 'delete'], ['organizations', 'export'],
      ['registrars', 'read'], ['registrars', 'create'], ['registrars', 'update'], ['registrars', 'delete'], ['registrars', 'export'],
      ['domains', 'read'], ['domains', 'create'], ['domains', 'update'], ['domains', 'delete'], ['domains', 'export'], ['domains', 'email'],
      ['users', 'read'],
      ['activity_logs', 'read'], ['activity_logs', 'export'],
      ['chat', 'read'], ['chat', 'create'], ['chat', 'update'],
      ['settings', 'read']
    ];

    for (const [module, action] of permissions) {
      await connection.execute(`
        INSERT INTO role_permissions (role_id, module, action, is_enabled) 
        VALUES (?, ?, ?, 1)
      `, [roleId, module, action]);
      console.log(`Added permission: ${module}:${action}`);
    }

    console.log('Custom role created successfully!');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

createRole(); 