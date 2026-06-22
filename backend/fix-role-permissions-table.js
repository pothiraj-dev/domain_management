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

async function fixRolePermissionsTable() {
  let connection;
  
  try {
    console.log('🔧 Fixing role_permissions table structure...');
    
    connection = await mysql.createConnection(config);
    
    // Check if the table exists and what columns it has
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
    `);
    
    console.log('Current columns:', columns.map(col => col.COLUMN_NAME));
    
    // Check if 'action' column exists
    const hasActionColumn = columns.some(col => col.COLUMN_NAME === 'action');
    const hasPermissionColumn = columns.some(col => col.COLUMN_NAME === 'permission');
    
    if (!hasActionColumn && hasPermissionColumn) {
      console.log('Renaming permission column to action...');
      
      // Rename the column from 'permission' to 'action'
      await connection.execute(`
        ALTER TABLE role_permissions 
        CHANGE COLUMN permission action VARCHAR(50) NOT NULL
      `);
      
      console.log('✅ Successfully renamed permission column to action');
    } else if (!hasActionColumn && !hasPermissionColumn) {
      console.log('Adding action column...');
      
      // Add the action column
      await connection.execute(`
        ALTER TABLE role_permissions 
        ADD COLUMN action VARCHAR(50) NOT NULL AFTER module
      `);
      
      console.log('✅ Successfully added action column');
    } else {
      console.log('✅ Action column already exists');
    }
    
    // Verify the table structure
    const [newColumns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Updated table structure:', newColumns.map(col => col.COLUMN_NAME));
    
    console.log('🎉 Role permissions table structure fixed successfully!');
    
  } catch (error) {
    console.error('❌ Error fixing role permissions table:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the fix
fixRolePermissionsTable(); 