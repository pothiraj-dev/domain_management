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

async function addIsEnabledColumn() {
  let connection;
  
  try {
    console.log('🔧 Adding is_enabled column to role_permissions table...');
    
    connection = await mysql.createConnection(config);
    
    // Check if the is_enabled column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      AND COLUMN_NAME = 'is_enabled'
    `);
    
    if (columns.length === 0) {
      console.log('Adding is_enabled column...');
      
      // Add the is_enabled column
      await connection.execute(`
        ALTER TABLE role_permissions 
        ADD COLUMN is_enabled BOOLEAN DEFAULT TRUE AFTER action
      `);
      
      console.log('✅ Successfully added is_enabled column');
    } else {
      console.log('✅ is_enabled column already exists');
    }
    
    // Also add updated_at column if it doesn't exist
    const [updatedAtColumns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      AND COLUMN_NAME = 'updated_at'
    `);
    
    if (updatedAtColumns.length === 0) {
      console.log('Adding updated_at column...');
      
      await connection.execute(`
        ALTER TABLE role_permissions 
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at
      `);
      
      console.log('✅ Successfully added updated_at column');
    } else {
      console.log('✅ updated_at column already exists');
    }
    
    // Verify the final table structure
    const [finalColumns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Final table structure:', finalColumns.map(col => col.COLUMN_NAME));
    
    console.log('🎉 Role permissions table structure updated successfully!');
    
  } catch (error) {
    console.error('❌ Error updating role permissions table:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the fix
addIsEnabledColumn(); 