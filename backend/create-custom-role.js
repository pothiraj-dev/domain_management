const { pool } = require('./config/database');

async function createCustomRole() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔧 Creating a new custom role with specific permissions...\n');
      
      // First, let's see current roles
      console.log('📋 Current roles:');
      const [currentRoles] = await connection.execute('SELECT * FROM roles');
      currentRoles.forEach(role => {
        console.log(`- ${role.name} (ID: ${role.id}, Active: ${role.is_active})`);
      });

      // Define the new role
      const newRoleName = 'custom_manager'; // You can change this name
      const newRoleDescription = 'Custom role with specific permissions for organizations, domains, and registrars';
      
      console.log(`\n🎯 Creating new role: ${newRoleName}`);
      
      // Check if role already exists
      const [existingRole] = await connection.execute('SELECT id FROM roles WHERE name = ?', [newRoleName]);
      if (existingRole.length > 0) {
        console.log(`❌ Role '${newRoleName}' already exists!`);
        return;
      }

      // Create the new role
      const [roleResult] = await connection.execute(`
        INSERT INTO roles (name, description, is_active, created_at, updated_at) 
        VALUES (?, ?, 1, NOW(), NOW())
      `, [newRoleName, newRoleDescription]);
      
      const newRoleId = roleResult.insertId;
      console.log(`✅ Created role '${newRoleName}' with ID: ${newRoleId}`);

      // Define permissions for the new role
      const rolePermissions = [
        // Dashboard - view only
        ['dashboard', 'read'],
        
        // Organizations - full access
        ['organizations', 'read'],
        ['organizations', 'create'],
        ['organizations', 'update'],
        ['organizations', 'delete'],
        ['organizations', 'export'],
        
        // Registrars - full access
        ['registrars', 'read'],
        ['registrars', 'create'],
        ['registrars', 'update'],
        ['registrars', 'delete'],
        ['registrars', 'export'],
        
        // Domains - full access
        ['domains', 'read'],
        ['domains', 'create'],
        ['domains', 'update'],
        ['domains', 'delete'],
        ['domains', 'export'],
        ['domains', 'email'],
        
        // Users - view only
        ['users', 'read'],
        
        // Activity Logs - view only
        ['activity_logs', 'read'],
        ['activity_logs', 'export'],
        
        // Chat - full access
        ['chat', 'read'],
        ['chat', 'create'],
        ['chat', 'update'],
        
        // Settings - view only
        ['settings', 'read']
      ];

      console.log('\n🔐 Adding permissions to the new role:');
      
      // Insert permissions
      for (const [module, action] of rolePermissions) {
        await connection.execute(`
          INSERT INTO role_permissions (role_id, module, action, is_enabled) 
          VALUES (?, ?, ?, 1)
        `, [newRoleId, module, action]);
        console.log(`✅ Added ${module}:${action}`);
      }

      // Verify the role and permissions
      console.log('\n📋 Verification - New role details:');
      const [roleDetails] = await connection.execute('SELECT * FROM roles WHERE id = ?', [newRoleId]);
      if (roleDetails.length > 0) {
        const role = roleDetails[0];
        console.log(`- Name: ${role.name}`);
        console.log(`- Description: ${role.description}`);
        console.log(`- Active: ${role.is_active}`);
        console.log(`- Created: ${role.created_at}`);
      }

      console.log('\n🔐 Verification - Role permissions:');
      const [rolePerms] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        WHERE rp.role_id = ?
        ORDER BY rp.module, rp.action
      `, [newRoleId]);
      
      rolePerms.forEach(perm => {
        console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
      });

      console.log('\n✅ Custom role created successfully!');
      console.log(`🎯 Role name: ${newRoleName}`);
      console.log(`📝 Description: ${newRoleDescription}`);
      console.log(`🔐 Total permissions: ${rolePerms.length}`);
      console.log('\n💡 You can now assign this role to users through the admin interface.');
      console.log('💡 Users with this role will have:');
      console.log('   - Full access to Organizations (view, add, edit, delete, export)');
      console.log('   - Full access to Registrars (view, add, edit, delete, export)');
      console.log('   - Full access to Domains (view, add, edit, delete, export, email)');
      console.log('   - View access to Users, Activity Logs, and Settings');
      console.log('   - Full access to Chat');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error creating custom role:', error);
  }
}

createCustomRole(); 