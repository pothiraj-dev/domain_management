const { pool } = require('./config/database');
const { generateTwoFactorSecret, generateQRCode } = require('./utils/twoFactorUtils');

async function showQRCode() {
  try {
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
    
    // Get the secret from database
    const [twoFactorRows] = await pool.query(
      'SELECT secret FROM two_factor_auth WHERE user_id = ? AND is_enabled = FALSE',
      [adminUser.id]
    );

    if (twoFactorRows.length === 0) {
      console.log('❌ No pending 2FA setup found. Run reset-2fa-for-admin.js first.');
      return;
    }

    // Generate QR code
    const secret = generateTwoFactorSecret(adminUser.email);
    const qrCodeUrl = await generateQRCode(secret);
    
    console.log('\n📱 QR Code for Google Authenticator:');
    console.log('=====================================');
    console.log(qrCodeUrl);
    console.log('=====================================');
    console.log('\n📋 Instructions:');
    console.log('1. Copy the QR code URL above');
    console.log('2. Paste it into your browser address bar');
    console.log('3. The QR code image will appear');
    console.log('4. Scan it with Google Authenticator app');
    console.log('5. Use the 6-digit code to log in');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

showQRCode(); 