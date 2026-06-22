const { pool } = require('./config/database');

async function checkUsers() {
  try {
    const connection = await pool.getConnection();
    
    try {
      console.log('Checking users in database...');
      
      const [users] = await connection.query(`
        SELECT id, name, email, role, status, created_at 
        FROM users 
        ORDER BY created_at DESC
      `);
      
      console.log('Users found:', users.length);
      users.forEach(user => {
        console.log(`- ID: ${user.id}, Name: ${user.name}, Email: ${user.email}, Role: ${user.role}, Status: ${user.status}`);
      });
      
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error checking users:', error);
  }
}

checkUsers(); 