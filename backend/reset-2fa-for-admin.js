const { pool } = require('./config/database');
const { generateTwoFactorSecret, generateQRCode, generateBackupCodes } = require('./utils/twoFactorUtils');
const { encrypt } = require('./utils/securityUtils');

async function reset2FAForAdmin() {
  try {
    console.log('🔐 Resetting 2FA for admin user...\n');

    // Get admin user
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE email = ? AND role = ?',
      ['admin@domain-system.com', 'admin']
    );

    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }

    const adminUser = users[0];
    console.log(`✅ Found admin user: ${adminUser.name} (${adminUser.email})`);

    // Delete existing 2FA setup
    await pool.query(
      'DELETE FROM two_factor_auth WHERE user_id = ?',
      [adminUser.id]
    );
    console.log('✅ Deleted existing 2FA setup');

    // Generate new 2FA secret
    const secret = generateTwoFactorSecret(adminUser.email);
    console.log(`✅ Generated new 2FA secret: ${secret.base32}`);

    // Generate QR code
    const qrCodeUrl = await generateQRCode(secret);
    console.log('✅ Generated new QR code');

    // Generate backup codes
    const backupCodes = generateBackupCodes(10);
    console.log('✅ Generated new backup codes');

    // Encrypt secret
    const encryptedSecret = encrypt(secret.base32);

    // Store in database (not enabled yet - will be enabled when user verifies)
    await pool.query(
      'INSERT INTO two_factor_auth (user_id, secret, is_enabled, backup_codes) VALUES (?, ?, FALSE, ?)',
      [adminUser.id, encryptedSecret, JSON.stringify(backupCodes)]
    );

    console.log('\n🎉 2FA has been reset for admin user!');
    console.log('\n📱 Next steps:');
    console.log('1. Install Google Authenticator or any authenticator app');
    console.log('2. Scan the QR code below with your app');
    console.log('3. Use the 6-digit code from your app to log in');
    console.log('\n🔑 Backup codes (save these securely):');
    backupCodes.forEach((code, index) => {
      console.log(`   ${index + 1}. ${code}`);
    });

    console.log('\n📋 QR Code URL (copy this to scan):');
    console.log(qrCodeUrl);

    console.log('\n✅ Admin user can now log in and will see the QR code setup page!');

  } catch (error) {
    console.error('❌ Error resetting 2FA for admin:', error);
  } finally {
    process.exit(0);
  }
}

reset2FAForAdmin(); 