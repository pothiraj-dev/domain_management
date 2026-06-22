const { pool } = require('./config/database');
const fs = require('fs');

async function executeSQL() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('🔧 Adding roles permissions to user role...');
      
      // Read and execute the SQL file
      const sqlContent = fs.readFileSync('./add-user-role-permissions.sql', 'utf8');
      const statements = sqlContent.split(';').filter(stmt => stmt.trim());
      
      for (const statement of statements) {
        if (statement.trim()) {
          console.log('Executing:', statement.trim().substring(0, 50) + '...');
          await connection.execute(statement);
        }
      }
      
      console.log('✅ SQL executed successfully!');
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('❌ Error executing SQL:', error);
  }
}

executeSQL(); 