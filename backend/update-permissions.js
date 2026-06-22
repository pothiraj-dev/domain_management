const { pool } = require('./config/database');

async function updatePermissions() {
  try {
    console.log('Updating permissions system...');
    
    // Clear existing permissions to ensure clean state
    await pool.query('DELETE FROM role_permissions');
    console.log('Cleared existing permissions');
    
    // Insert admin permissions with all granular permissions
    const adminPermissions = [
      // Dashboard
      ['dashboard', 'read'], ['dashboard', 'write'], ['dashboard', 'delete'], ['dashboard', 'export'],
      // Organizations
      ['organizations', 'read'], ['organizations', 'write'], ['organizations', 'delete'], 
      ['organizations', 'create'], ['organizations', 'update'], ['organizations', 'export'], ['organizations', 'history'],
      // Registrars
      ['registrars', 'read'], ['registrars', 'write'], ['registrars', 'delete'], 
      ['registrars', 'create'], ['registrars', 'update'], ['registrars', 'export'], ['registrars', 'history'],
      // Domains
      ['domains', 'read'], ['domains', 'write'], ['domains', 'delete'], 
      ['domains', 'create'], ['domains', 'update'], ['domains', 'export'], ['domains', 'email'], ['domains', 'history'],
      // Tasks
      ['tasks', 'read'], ['tasks', 'write'], ['tasks', 'delete'], 
      ['tasks', 'create'], ['tasks', 'update'], ['tasks', 'export'], ['tasks', 'history'],
      // Users
      ['users', 'read'], ['users', 'write'], ['users', 'delete'], 
      ['users', 'create'], ['users', 'update'], ['users', 'export'], ['users', 'history'], ['users', 'manage'],
      // Roles
      ['roles', 'read'], ['roles', 'write'], ['roles', 'delete'], 
      ['roles', 'create'], ['roles', 'update'], ['roles', 'export'], ['roles', 'history'], ['roles', 'manage'],
      // Time Logs
      ['time_logs', 'read'], ['time_logs', 'write'], ['time_logs', 'delete'], 
      ['time_logs', 'create'], ['time_logs', 'update'], ['time_logs', 'export'], ['time_logs', 'history'],
      // Activity Logs
      ['activity_logs', 'read'], ['activity_logs', 'export'],
      // Chat
      ['chat', 'read'], ['chat', 'write'], ['chat', 'create'], ['chat', 'update'],
      // Reports
      ['reports', 'read'], ['reports', 'write'], ['reports', 'export'],
      // Settings
      ['settings', 'read'], ['settings', 'write'], ['settings', 'update'], ['settings', 'manage']
    ];
    
    for (const [module, permission] of adminPermissions) {
      await pool.query(`
        INSERT INTO role_permissions (role_id, module, permission) 
        SELECT r.id, ?, ? FROM roles r WHERE r.name = 'admin'
      `, [module, permission]);
    }
    console.log('Admin permissions updated');
    
    // Insert manager permissions
    const managerPermissions = [
      // Dashboard
      ['dashboard', 'read'], ['dashboard', 'write'], ['dashboard', 'export'],
      // Organizations
      ['organizations', 'read'], ['organizations', 'write'], ['organizations', 'create'], 
      ['organizations', 'update'], ['organizations', 'export'], ['organizations', 'history'],
      // Registrars
      ['registrars', 'read'], ['registrars', 'write'], ['registrars', 'create'], 
      ['registrars', 'update'], ['registrars', 'export'], ['registrars', 'history'],
      // Domains
      ['domains', 'read'], ['domains', 'write'], ['domains', 'create'], 
      ['domains', 'update'], ['domains', 'export'], ['domains', 'email'], ['domains', 'history'],
      // Tasks
      ['tasks', 'read'], ['tasks', 'write'], ['tasks', 'create'], 
      ['tasks', 'update'], ['tasks', 'export'], ['tasks', 'history'],
      // Time Logs
      ['time_logs', 'read'], ['time_logs', 'write'], ['time_logs', 'create'], 
      ['time_logs', 'update'], ['time_logs', 'export'], ['time_logs', 'history'],
      // Activity Logs
      ['activity_logs', 'read'], ['activity_logs', 'export'],
      // Chat
      ['chat', 'read'], ['chat', 'write'], ['chat', 'create'], ['chat', 'update'],
      // Reports
      ['reports', 'read'], ['reports', 'export'],
      // Settings
      ['settings', 'read'], ['settings', 'write']
    ];
    
    for (const [module, permission] of managerPermissions) {
      await pool.query(`
        INSERT INTO role_permissions (role_id, module, permission) 
        SELECT r.id, ?, ? FROM roles r WHERE r.name = 'manager'
      `, [module, permission]);
    }
    console.log('Manager permissions updated');
    
    // Insert user permissions
    const userPermissions = [
      // Dashboard
      ['dashboard', 'read'],
      // Organizations
      ['organizations', 'read'],
      // Registrars
      ['registrars', 'read'],
      // Domains
      ['domains', 'read'],
      // Tasks
      ['tasks', 'read'], ['tasks', 'write'], ['tasks', 'update'],
      // Time Logs
      ['time_logs', 'read'], ['time_logs', 'write'], ['time_logs', 'create'], ['time_logs', 'update'],
      // Activity Logs
      ['activity_logs', 'read'],
      // Chat
      ['chat', 'read'], ['chat', 'write'], ['chat', 'create'], ['chat', 'update'],
      // Reports
      ['reports', 'read'],
      // Settings
      ['settings', 'read']
    ];
    
    for (const [module, permission] of userPermissions) {
      await pool.query(`
        INSERT INTO role_permissions (role_id, module, permission) 
        SELECT r.id, ?, ? FROM roles r WHERE r.name = 'user'
      `, [module, permission]);
    }
    console.log('User permissions updated');
    
    console.log('Permissions update completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error updating permissions:', error);
    process.exit(1);
  }
}

updatePermissions(); 