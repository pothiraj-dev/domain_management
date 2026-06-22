const { pool } = require('./config/database');

async function fixPermissionNames() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔧 Fixing permission names in database...');
      
      // Define the permission name mappings (old -> new)
      const permissionMappings = [
        ['view', 'read'],
        ['add', 'create'],
        ['edit', 'update']
      ];
      
      // Update each permission mapping
      for (const [oldName, newName] of permissionMappings) {
        console.log(`Updating ${oldName} -> ${newName}...`);
        
        const [result] = await connection.execute(
          'UPDATE role_permissions SET action = ? WHERE action = ?',
          [newName, oldName]
        );
        
        console.log(`✅ Updated ${result.affectedRows} permissions from ${oldName} to ${newName}`);
      }
      
      // Verify the changes
      console.log('\n📋 Verifying updated permissions...');
      const [allPermissions] = await connection.execute(
        'SELECT DISTINCT action FROM role_permissions ORDER BY action'
      );
      
      console.log('Available permission actions:');
      allPermissions.forEach(perm => {
        console.log(`- ${perm.action}`);
      });
      
      // Check admin permissions specifically
      console.log('\n👑 Admin permissions after fix:');
      const [adminPermissions] = await connection.execute(`
        SELECT rp.module, rp.action, rp.is_enabled
        FROM role_permissions rp 
        JOIN roles r ON rp.role_id = r.id 
        WHERE r.name = 'admin' AND rp.is_enabled = 1
        ORDER BY rp.module, rp.action
      `);
      
      adminPermissions.forEach(perm => {
        console.log(`- ${perm.module}:${perm.action} (enabled: ${perm.is_enabled})`);
      });
      
      console.log('\n✅ Permission names fixed successfully!');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error fixing permission names:', error);
  }
}

fixPermissionNames(); 