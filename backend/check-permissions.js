const mysql = require('mysql2/promise');
require('dotenv').config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'domain_management'
};

async function checkPermissions() {
  let connection;
  
  try {
    console.log('🔍 Checking permissions structure...');
    connection = await mysql.createConnection(config);
    
    // Check table structure
    const [columns] = await connection.query('DESCRIBE role_permissions');
    console.log('\n📋 role_permissions table structure:');
    columns.forEach(col => {
      console.log(`  ${col.Field} - ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''}`);
    });
    
    // Check roles
    const [roles] = await connection.query('SELECT * FROM roles');
    console.log('\n👥 Available roles:');
    roles.forEach(role => {
      console.log(`  ${role.id}: ${role.name} - ${role.description}`);
    });
    
    // Check user role permissions
    const [userPermissions] = await connection.query(`
      SELECT rp.*, r.name as role_name 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = 'user'
      ORDER BY rp.module, rp.action
    `);
    
    console.log('\n🔑 User role permissions:');
    if (userPermissions.length === 0) {
      console.log('  ❌ No permissions found for user role!');
    } else {
      userPermissions.forEach(perm => {
        console.log(`  ${perm.module}: ${perm.action} (enabled: ${perm.is_enabled})`);
      });
    }
    
    // Check if there are any domains permissions for user
    const [domainPermissions] = await connection.query(`
      SELECT rp.*, r.name as role_name 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = 'user' AND rp.module = 'domains'
    `);
    
    console.log('\n🌐 User domain permissions:');
    if (domainPermissions.length === 0) {
      console.log('  ❌ No domain permissions found for user role!');
    } else {
      domainPermissions.forEach(perm => {
        console.log(`  ${perm.action} (enabled: ${perm.is_enabled})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking permissions:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkPermissions(); 