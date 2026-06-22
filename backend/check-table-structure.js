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

async function checkTableStructure() {
  let connection;
  
  try {
    console.log('🔍 Checking role_permissions table structure...');
    
    connection = await mysql.createConnection(config);
    
    // Check current table structure
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Current table structure:');
    columns.forEach(col => {
      console.log(`  ${col.COLUMN_NAME}: ${col.DATA_TYPE} ${col.IS_NULLABLE === 'NO' ? 'NOT NULL' : 'NULL'} ${col.COLUMN_DEFAULT ? `DEFAULT ${col.COLUMN_DEFAULT}` : ''}`);
    });
    
    // Check for missing columns
    const columnNames = columns.map(col => col.COLUMN_NAME);
    const requiredColumns = ['id', 'role_id', 'module', 'action', 'is_enabled', 'created_at', 'updated_at'];
    
    const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));
    
    if (missingColumns.length > 0) {
      console.log('\nMissing columns:', missingColumns);
      
      // Add missing columns
      for (const col of missingColumns) {
        try {
          if (col === 'is_enabled') {
            await connection.execute(`
              ALTER TABLE role_permissions 
              ADD COLUMN is_enabled BOOLEAN DEFAULT TRUE AFTER action
            `);
            console.log(`✅ Added ${col} column`);
          } else if (col === 'created_at') {
            await connection.execute(`
              ALTER TABLE role_permissions 
              ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER is_enabled
            `);
            console.log(`✅ Added ${col} column`);
          } else if (col === 'updated_at') {
            await connection.execute(`
              ALTER TABLE role_permissions 
              ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at
            `);
            console.log(`✅ Added ${col} column`);
          }
        } catch (error) {
          console.log(`⚠️ Could not add ${col} column:`, error.message);
        }
      }
    } else {
      console.log('\n✅ All required columns are present');
    }
    
    // Final structure check
    const [finalColumns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'domain_management' 
      AND TABLE_NAME = 'role_permissions'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('\nFinal table structure:', finalColumns.map(col => col.COLUMN_NAME));
    
  } catch (error) {
    console.error('❌ Error checking table structure:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the check
checkTableStructure(); 