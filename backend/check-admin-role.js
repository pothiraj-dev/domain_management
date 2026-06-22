const { pool } = require('./config/database');

async function checkAdminRole() {
  try {
    console.log('Checking admin user role...');
    
    const [users] = await pool.query(
      'SELECT id, name, email, role, status FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );
    
    if (users.length > 0) {
      const adminUser = users[0];
      console.log('✅ Admin user found:');
      console.log('   ID:', adminUser.id);
      console.log('   Name:', adminUser.name);
      console.log('   Email:', adminUser.email);
      console.log('   Role:', adminUser.role);
      console.log('   Status:', adminUser.status);
      
      if (adminUser.role !== 'admin') {
        console.log('⚠️  WARNING: Admin user role is not "admin"!');
        console.log('   Expected: admin');
        console.log('   Actual:', adminUser.role);
      } else {
        console.log('✅ Admin user has correct role');
      }
    } else {
      console.log('❌ Admin user not found');
    }
    
  } catch (error) {
    console.error('❌ Error checking admin role:', error.message);
  } finally {
    await pool.end();
  }
}

checkAdminRole(); 