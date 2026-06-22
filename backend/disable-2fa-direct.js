const mysql = require('mysql2/promise');
const config = require('./config/database');

async function disable2FADirect() {
  let connection;
  
  try {
    console.log('🔐 Disabling 2FA Directly in Database\n');
    
    connection = await mysql.createConnection(config);
    console.log('✅ Database connection established successfully');

    // Get admin user
    const [users] = await connection.execute(`
      SELECT id, name, email, role 
      FROM users 
      WHERE email = 'admin@domain-system.com'
    `);

    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }

    const adminUser = users[0];
    console.log(`👤 Found admin user: ${adminUser.name} (ID: ${adminUser.id})`);

    // Disable 2FA in users table
    await connection.execute(`
      UPDATE users 
      SET two_factor_enabled = 0
      WHERE id = ?
    `, [adminUser.id]);

    console.log('✅ Disabled 2FA in users table');

    // Disable 2FA in two_factor_auth table
    await connection.execute(`
      UPDATE two_factor_auth 
      SET is_enabled = 0
      WHERE user_id = ?
    `, [adminUser.id]);

    console.log('✅ Disabled 2FA in two_factor_auth table');

    // Verify the changes
    const [updatedUsers] = await connection.execute(`
      SELECT id, name, email, two_factor_enabled
      FROM users 
      WHERE id = ?
    `, [adminUser.id]);

    const [twoFactorRecords] = await connection.execute(`
      SELECT user_id, is_enabled
      FROM two_factor_auth 
      WHERE user_id = ?
    `, [adminUser.id]);

    console.log('\n📊 Updated Status:');
    console.log(`  - users.two_factor_enabled: ${updatedUsers[0]?.two_factor_enabled}`);
    console.log(`  - two_factor_auth.is_enabled: ${twoFactorRecords[0]?.is_enabled || 'No record'}`);

    console.log('\n🎉 2FA Disabled Successfully!');
    console.log('\n📋 Next Steps:');
    console.log('1. Wait 15 minutes for rate limit to reset');
    console.log('2. Try logging in again with admin@domain-system.com / admin123');
    console.log('3. You should now be able to log in without 2FA');
    console.log('4. After login, you can create new users');

  } catch (error) {
    console.error('❌ Error disabling 2FA:', error.message);
    if (error.sqlMessage) {
      console.error('SQL Error:', error.sqlMessage);
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

disable2FADirect(); 