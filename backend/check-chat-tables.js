const { pool } = require('./config/database');
const fs = require('fs');
const path = require('path');

async function checkAndInitChatTables() {
  try {
    console.log('Checking chat database tables...');
    
    const connection = await pool.getConnection();
    
    try {
      // Check if chat tables exist
      const [tables] = await connection.query(`
        SHOW TABLES LIKE 'chat_%'
      `);
      
      console.log('Existing chat tables:', tables.map(t => Object.values(t)[0]));
      
      if (tables.length === 0) {
        console.log('No chat tables found. Initializing...');
        
        // Read and execute chat SQL
        const chatSqlPath = path.join(__dirname, 'config', 'chat.sql');
        const chatSql = fs.readFileSync(chatSqlPath, 'utf8');
        
        const statements = chatSql
          .split(';')
          .map(stmt => stmt.trim())
          .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        for (const statement of statements) {
          if (statement.trim()) {
            try {
              await connection.query(statement);
              console.log('✅ Executed:', statement.substring(0, 50) + '...');
            } catch (error) {
              console.error('❌ Error executing:', error.message);
            }
          }
        }
        
        console.log('✅ Chat tables initialized!');
      } else {
        console.log('✅ Chat tables already exist');
      }
      
    } finally {
      connection.release();
    }
    
  } catch (error) {
    console.error('❌ Error checking chat tables:', error);
    throw error;
  }
}

// Run if this file is executed directly
if (require.main === module) {
  checkAndInitChatTables()
    .then(() => {
      console.log('Chat tables check complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Chat tables check failed:', error);
      process.exit(1);
    });
}

module.exports = { checkAndInitChatTables }; 