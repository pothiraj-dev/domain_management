const { pool } = require('./config/database');
const fs = require('fs');
const path = require('path');

async function initChatDatabase() {
  try {
    console.log('Initializing chat database tables...');
    
    // Read the chat SQL file
    const chatSqlPath = path.join(__dirname, 'config', 'chat.sql');
    console.log('Reading SQL file from:', chatSqlPath);
    
    if (!fs.existsSync(chatSqlPath)) {
      throw new Error(`Chat SQL file not found at: ${chatSqlPath}`);
    }
    
    const chatSql = fs.readFileSync(chatSqlPath, 'utf8');
    console.log('SQL file content length:', chatSql.length);
    
    // Split the SQL file into individual statements
    const statements = chatSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log('Found', statements.length, 'SQL statements to execute');
    
    const connection = await pool.getConnection();
    
    try {
      // Execute each statement
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i];
        if (statement.trim()) {
          console.log(`Executing statement ${i + 1}/${statements.length}: ${statement.substring(0, 80)}...`);
          try {
            await connection.query(statement);
            console.log(`✅ Statement ${i + 1} executed successfully`);
          } catch (error) {
            console.error(`❌ Error executing statement ${i + 1}:`, error.message);
            // Continue with other statements
          }
        }
      }
      
      console.log('✅ Chat database tables initialization completed!');
      
      // Verify tables were created
      const [tables] = await connection.query(`
        SHOW TABLES LIKE 'chat_%'
      `);
      
      console.log('Created tables:', tables.map(t => Object.values(t)[0]));
      
      // Check if users table exists (required for foreign keys)
      const [userTables] = await connection.query(`
        SHOW TABLES LIKE 'users'
      `);
      
      if (userTables.length === 0) {
        console.log('⚠️  Warning: users table not found. Chat tables may have foreign key issues.');
      } else {
        console.log('✅ users table found - foreign keys should work correctly');
      }
      
    } finally {
      connection.release();
    }
    
  } catch (error) {
    console.error('❌ Error initializing chat database:', error);
    throw error;
  }
}

// Run if this file is executed directly
if (require.main === module) {
  initChatDatabase()
    .then(() => {
      console.log('Chat database initialization complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Chat database initialization failed:', error);
      process.exit(1);
    });
}

module.exports = { initChatDatabase }; 