const { pool } = require('./config/database');

async function disableAdmin2FA() {
  try {
    console.log('Disabling 2FA for admin user...');
    
    // Get admin user ID
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );
    
    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }
    
    const adminUser = users[0];
    console.log(`Found admin user: ${adminUser.name} (ID: ${adminUser.id})`);
    
    // Disable 2FA
    await pool.query(
      'UPDATE two_factor_auth SET is_enabled = FALSE WHERE user_id = ?',
      [adminUser.id]
    );
    
    // Update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = FALSE WHERE id = ?',
      [adminUser.id]
    );
    
    console.log('✅ 2FA disabled for admin user');
    console.log('You can now test the admin 2FA management functionality');
    
  } catch (error) {
    console.error('Error disabling admin 2FA:', error);
  } finally {
    await pool.end();
  }
}

disableAdmin2FA(); 