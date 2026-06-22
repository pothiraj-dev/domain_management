const { pool } = require('./config/database');
const { generateTwoFactorSecret, generateQRCode, generateBackupCodes } = require('./utils/twoFactorUtils');
const { encrypt } = require('./utils/securityUtils');

async function enable2FAForAdmin() {
  try {
    console.log('🔧 Enabling 2FA for Admin User\n');

    // Get admin user
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );

    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }

    const admin = users[0];
    console.log(`Found admin: ${admin.name} (ID: ${admin.id})`);

    // Check current 2FA status
    const [twoFactorRecords] = await pool.query(
      'SELECT user_id, is_enabled FROM two_factor_auth WHERE user_id = ?',
      [admin.id]
    );

    console.log('\n📊 Current Status:');
    console.log(`  - users.two_factor_enabled: ${users[0].two_factor_enabled || 0}`);
    console.log(`  - two_factor_auth records: ${twoFactorRecords.length}`);

    if (twoFactorRecords.length > 0) {
      console.log(`  - two_factor_auth.is_enabled: ${twoFactorRecords[0].is_enabled}`);
    }

    // Enable 2FA in both tables
    console.log('\n🔧 Enabling 2FA...');

    // Update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = TRUE WHERE id = ?',
      [admin.id]
    );
    console.log('✅ Updated users.two_factor_enabled = TRUE');

    // Update or create two_factor_auth record
    if (twoFactorRecords.length > 0) {
      await pool.query(
        'UPDATE two_factor_auth SET is_enabled = TRUE WHERE user_id = ?',
        [admin.id]
      );
      console.log('✅ Updated two_factor_auth.is_enabled = TRUE');
    } else {
      // Create a new record (you'll need to complete 2FA setup later)
      await pool.query(
        'INSERT INTO two_factor_auth (user_id, is_enabled) VALUES (?, TRUE)',
        [admin.id]
      );
      console.log('✅ Created new two_factor_auth record with is_enabled = TRUE');
    }

    // Verify the changes
    const [finalUser] = await pool.query(
      'SELECT two_factor_enabled FROM users WHERE id = ?',
      [admin.id]
    );

    const [finalTwoFactor] = await pool.query(
      'SELECT is_enabled FROM two_factor_auth WHERE user_id = ?',
      [admin.id]
    );

    console.log('\n🎯 Final Status:');
    console.log(`  - users.two_factor_enabled: ${finalUser[0].two_factor_enabled}`);
    console.log(`  - two_factor_auth.is_enabled: ${finalTwoFactor[0]?.is_enabled || 'No record'}`);

    console.log('\n⚠️  Important:');
    console.log('  - 2FA is now enabled in the database');
    console.log('  - You will need to complete 2FA setup when you log in next time');
    console.log('  - The system will show you a QR code to scan with your authenticator app');

  } catch (error) {
    console.error('❌ Error enabling 2FA:', error);
  } finally {
    await pool.end();
  }
}

enable2FAForAdmin(); 