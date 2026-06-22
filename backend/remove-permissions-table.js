const mysql = require('mysql2/promise');
const config = require('./config/database');

async function removePermissionsTable() {
  let connection;
  
  try {
    console.log('🗑️ Removing permissions table...');
    
    connection = await mysql.createConnection(config);
    
    // Drop permissions table if it exists
    await connection.execute('DROP TABLE IF EXISTS permissions');
    console.log('✅ Permissions table removed successfully');
    
    console.log('🎉 Permissions table removal completed!');
    
  } catch (error) {
    console.error('❌ Error removing permissions table:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the removal
removePermissionsTable(); 