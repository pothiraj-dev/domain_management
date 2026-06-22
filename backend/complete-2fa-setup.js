const mysql = require('mysql2/promise');
const config = require('./config/database');
const { generateSecret, generateQRCode } = require('./utils/twoFactorUtils');

async function complete2FASetup() {
  let connection;
  
  try {
    console.log('🔐 Completing 2FA Setup for Admin User\n');
    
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

    // Generate new secret
    const secret = generateSecret();
    console.log(`🔑 Generated new secret: ${secret}`);

    // Generate QR code URL
    const qrCodeUrl = generateQRCode(adminUser.email, secret);
    console.log(`📱 QR Code URL: ${qrCodeUrl}`);

    // Update the two_factor_auth table with the new secret
    await connection.execute(`
      UPDATE two_factor_auth 
      SET secret = ?, is_enabled = 1, created_at = NOW()
      WHERE user_id = ?
    `, [secret, adminUser.id]);

    console.log('✅ Updated two_factor_auth table with new secret');

    // Verify the update
    const [twoFactorRecords] = await connection.execute(`
      SELECT user_id, secret, is_enabled, created_at
      FROM two_factor_auth 
      WHERE user_id = ?
    `, [adminUser.id]);

    if (twoFactorRecords.length > 0) {
      const record = twoFactorRecords[0];
      console.log('\n📊 Updated 2FA Record:');
      console.log(`  - User ID: ${record.user_id}`);
      console.log(`  - Secret: ${record.secret}`);
      console.log(`  - Is Enabled: ${record.is_enabled}`);
      console.log(`  - Created: ${record.created_at}`);
    }

    console.log('\n🎉 2FA Setup Completed!');
    console.log('\n📋 Next Steps:');
    console.log('1. Open the QR code URL in your browser:');
    console.log(`   ${qrCodeUrl}`);
    console.log('2. Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)');
    console.log('3. Enter the 6-digit code from your app to complete setup');
    console.log('4. After setup, you can log in normally with 2FA');

  } catch (error) {
    console.error('❌ Error completing 2FA setup:', error.message);
    if (error.sqlMessage) {
      console.error('SQL Error:', error.sqlMessage);
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

complete2FASetup(); 