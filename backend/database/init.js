const { pool } = require('../config/database');
const fs = require('fs');
const path = require('path');

const initializeDatabase = async () => {
  try {
    const initSqlPath = path.join(__dirname, '../config/init.sql');
    const initSql = fs.readFileSync(initSqlPath, 'utf-8');
    const statements = initSql.split(/;\s*$/m);

    for (const statement of statements) {
      if (statement.trim().length > 0) {
        await pool.query(statement);
      }
    }
    console.log('Database initialized successfully.');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  } finally {
    // End the pool connection if it's a script execution
    if (require.main === module) {
      pool.end();
    }
  }
};

// If the script is run directly, initialize the database
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase }; 