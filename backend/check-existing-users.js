const mysql = require('mysql2/promise');
const config = require('./config/database');

async function checkExistingUsers() {
  let connection;
  
  try {
    console.log('🔍 Checking existing users in database...\n');
    
    connection = await mysql.createConnection(config);
    console.log('✅ Database connection established successfully');

    // Check users table
    const [users] = await connection.execute(`
      SELECT id, name, email, role, status, created_at 
      FROM users 
      ORDER BY id
    `);

    console.log(`📊 Found ${users.length} users in database:`);
    console.log('─'.repeat(80));
    
    if (users.length === 0) {
      console.log('No users found in database');
    } else {
      users.forEach(user => {
        console.log(`ID: ${user.id} | Name: ${user.name} | Email: ${user.email} | Role: ${user.role} | Status: ${user.status} | Created: ${user.created_at}`);
      });
    }

    console.log('\n🎉 User check completed!');

  } catch (error) {
    console.error('❌ Error checking users:', error.message);
    if (error.sqlMessage) {
      console.error('SQL Error:', error.sqlMessage);
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkExistingUsers(); 