const { pool } = require('./config/database');

async function testDatabaseConnection() {
  try {
    console.log('Testing database connection...');
    
    // Test basic connection
    const [result] = await pool.query('SELECT 1 as test');
    console.log('✅ Database connection successful:', result[0]);
    
    // Test roles table
    const [roles] = await pool.query('SELECT * FROM roles');
    console.log('✅ Roles table accessible, found', roles.length, 'roles');
    
    // Test role_permissions table
    const [permissions] = await pool.query('SELECT * FROM role_permissions');
    console.log('✅ Role permissions table accessible, found', permissions.length, 'permissions');
    
    // Test users table
    const [users] = await pool.query('SELECT id, name, email, role FROM users');
    console.log('✅ Users table accessible, found', users.length, 'users');
    
    // Show admin user
    const adminUser = users.find(user => user.role === 'admin');
    if (adminUser) {
      console.log('✅ Admin user found:', adminUser.email);
    } else {
      console.log('⚠️ No admin user found');
    }
    
    console.log('\n🎉 All database tests passed!');
    
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    console.error('Full error:', error);
  } finally {
    await pool.end();
  }
}

testDatabaseConnection(); 