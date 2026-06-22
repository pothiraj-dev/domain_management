const mysql = require('mysql2/promise');
require('dotenv').config();

// Use the same database configuration as the main app
const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'domain_management',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

async function setupRolesPermissions() {
  let connection;
  
  try {
    console.log('🔧 Setting up roles and permissions system...');
    console.log('Database config:', { 
      host: config.host, 
      user: config.user, 
      database: config.database 
    });
    
    connection = await mysql.createConnection(config);
    
    // Create roles table
    const createRolesTable = `
      CREATE TABLE IF NOT EXISTS roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    
    await connection.execute(createRolesTable);
    console.log('✅ Roles table created successfully');
    
    // Create role_permissions table
    const createRolePermissionsTable = `
      CREATE TABLE IF NOT EXISTS role_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        role_id INT NOT NULL,
        module VARCHAR(50) NOT NULL,
        action VARCHAR(50) NOT NULL,
        is_enabled BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        UNIQUE KEY unique_role_module_action (role_id, module, action)
      )
    `;
    
    await connection.execute(createRolePermissionsTable);
    console.log('✅ Role permissions table created successfully');
    
    // Create user_roles table
    const createUserRolesTable = `
      CREATE TABLE IF NOT EXISTS user_roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_role (user_id, role_id)
      )
    `;
    
    await connection.execute(createUserRolesTable);
    console.log('✅ User roles table created successfully');
    
    // Insert default roles
    const defaultRoles = [
      { name: 'admin', description: 'Full system administrator with all permissions' },
      { name: 'manager', description: 'Manager with limited administrative permissions' },
      { name: 'user', description: 'Standard user with basic permissions' }
    ];
    
    for (const role of defaultRoles) {
      try {
        await connection.execute(
          'INSERT INTO roles (name, description) VALUES (?, ?)',
          [role.name, role.description]
        );
        console.log(`✅ Role '${role.name}' created`);
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') {
          console.error(`❌ Error creating role '${role.name}':`, error.message);
        } else {
          console.log(`ℹ️ Role '${role.name}' already exists`);
        }
      }
    }
    
    // Get role IDs
    const [roles] = await connection.query('SELECT id, name FROM roles');
    const roleMap = {};
    roles.forEach(role => {
      roleMap[role.name] = role.id;
    });
    
    // Define modules and actions
    const modules = [
      'dashboard',
      'organizations', 
      'registrars',
      'domains',
      'tasks',
      'users',
      'roles',
      'time_logs',
      'activity_logs',
      'chat',
      'reports',
      'settings'
    ];
    
    const actions = [
      'view',
      'add',
      'edit', 
      'delete',
      'export',
      'email',
      'history',
      'manage'
    ];
    
    // Define default permissions for each role
    const rolePermissions = {
      admin: {
        dashboard: ['view', 'add', 'edit', 'delete', 'export'],
        organizations: ['view', 'add', 'edit', 'delete', 'export', 'history'],
        registrars: ['view', 'add', 'edit', 'delete', 'export', 'history'],
        domains: ['view', 'add', 'edit', 'delete', 'export', 'email', 'history'],
        tasks: ['view', 'add', 'edit', 'delete', 'export', 'history'],
        users: ['view', 'add', 'edit', 'delete', 'export', 'history', 'manage'],
        roles: ['view', 'add', 'edit', 'delete', 'export', 'history', 'manage'],
        time_logs: ['view', 'add', 'edit', 'delete', 'export', 'history'],
        activity_logs: ['view', 'export'],
        chat: ['view', 'add', 'edit'],
        reports: ['view', 'add', 'edit', 'export'],
        settings: ['view', 'add', 'edit', 'manage']
      },
      manager: {
        dashboard: ['view', 'add', 'edit', 'export'],
        organizations: ['view', 'add', 'edit', 'export', 'history'],
        registrars: ['view', 'add', 'edit', 'export', 'history'],
        domains: ['view', 'add', 'edit', 'export', 'email', 'history'],
        tasks: ['view', 'add', 'edit', 'export', 'history'],
        time_logs: ['view', 'add', 'edit', 'export', 'history'],
        activity_logs: ['view', 'export'],
        chat: ['view', 'add', 'edit'],
        reports: ['view', 'export'],
        settings: ['view', 'add', 'edit']
      },
      user: {
        dashboard: ['view'],
        organizations: ['view'],
        registrars: ['view'],
        domains: ['view'],
        tasks: ['view', 'add', 'edit'],
        time_logs: ['view', 'add', 'edit'],
        activity_logs: ['view'],
        chat: ['view', 'add', 'edit'],
        reports: ['view'],
        settings: ['view']
      }
    };
    
    // Clear existing role permissions
    await connection.execute('DELETE FROM role_permissions');
    console.log('🧹 Cleared existing role permissions');
    
    // Insert permissions for each role
    for (const [roleName, permissions] of Object.entries(rolePermissions)) {
      const roleId = roleMap[roleName];
      if (!roleId) {
        console.log(`⚠️ Role '${roleName}' not found, skipping permissions`);
        continue;
      }
      
      console.log(`👤 Setting up permissions for role '${roleName}'`);
      
      for (const [module, actions] of Object.entries(permissions)) {
        for (const action of actions) {
          try {
            await connection.execute(
              'INSERT INTO role_permissions (role_id, module, action, is_enabled) VALUES (?, ?, ?, ?)',
              [roleId, module, action, true]
            );
          } catch (error) {
            if (error.code !== 'ER_DUP_ENTRY') {
              console.error(`❌ Error inserting permission ${module}:${action} for role ${roleName}:`, error.message);
            }
          }
        }
      }
    }
    
    // Assign roles to existing users
    console.log('👥 Assigning roles to existing users...');
    
    // Get existing users
    const [users] = await connection.query('SELECT id, role FROM users');
    
    // Clear existing user roles
    await connection.execute('DELETE FROM user_roles');
    
    for (const user of users) {
      const roleId = roleMap[user.role] || roleMap.user;
      try {
        await connection.execute(
          'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
          [user.id, roleId]
        );
        console.log(`✅ Assigned role '${user.role}' to user ${user.id}`);
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') {
          console.error(`❌ Error assigning role to user ${user.id}:`, error.message);
        }
      }
    }
    
    // Verify setup
    const [roleCount] = await connection.query('SELECT COUNT(*) as count FROM roles');
    const [permissionCount] = await connection.query('SELECT COUNT(*) as count FROM role_permissions');
    const [userRoleCount] = await connection.query('SELECT COUNT(*) as count FROM user_roles');
    
    console.log(`\n📊 Setup Summary:`);
    console.log(`  Roles: ${roleCount[0].count}`);
    console.log(`  Role Permissions: ${permissionCount[0].count}`);
    console.log(`  User Role Assignments: ${userRoleCount[0].count}`);
    
    console.log('\n🎉 Roles and permissions system setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Error setting up roles and permissions:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the setup
setupRolesPermissions(); 