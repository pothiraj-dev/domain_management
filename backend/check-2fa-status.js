const { pool } = require('./config/database');

async function check2FAStatus() {
  try {
    console.log('🔍 Checking 2FA Status in Database\n');

    // Check admin user status
    const [users] = await pool.query(
      'SELECT id, name, email, role, two_factor_enabled FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );

    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }

    const admin = users[0];
    console.log('👤 Admin User:');
    console.log(`  - ID: ${admin.id}`);
    console.log(`  - Name: ${admin.name}`);
    console.log(`  - Email: ${admin.email}`);
    console.log(`  - Role: ${admin.role}`);
    console.log(`  - users.two_factor_enabled: ${admin.two_factor_enabled}`);

    // Check two_factor_auth table
    const [twoFactorRecords] = await pool.query(
      'SELECT user_id, is_enabled, created_at FROM two_factor_auth WHERE user_id = ?',
      [admin.id]
    );

    console.log('\n🔐 Two-Factor Auth Records:');
    if (twoFactorRecords.length === 0) {
      console.log('  - No records found in two_factor_auth table');
    } else {
      twoFactorRecords.forEach((record, index) => {
        console.log(`  - Record ${index + 1}:`);
        console.log(`    - User ID: ${record.user_id}`);
        console.log(`    - Is Enabled: ${record.is_enabled}`);
        console.log(`    - Created: ${record.created_at}`);
      });
    }

    // Check if there's a mismatch
    const twoFactorEnabled = twoFactorRecords.some(record => record.is_enabled === 1);
    const usersTableEnabled = admin.two_factor_enabled === 1;

    console.log('\n📊 Status Summary:');
    console.log(`  - two_factor_auth.is_enabled: ${twoFactorEnabled}`);
    console.log(`  - users.two_factor_enabled: ${usersTableEnabled}`);
    console.log(`  - Status Match: ${twoFactorEnabled === usersTableEnabled ? '✅' : '❌'}`);

    if (twoFactorEnabled !== usersTableEnabled) {
      console.log('\n🔧 Fixing mismatch...');
      
      if (twoFactorEnabled) {
        // 2FA is enabled in two_factor_auth, update users table
        await pool.query(
          'UPDATE users SET two_factor_enabled = TRUE WHERE id = ?',
          [admin.id]
        );
        console.log('✅ Updated users.two_factor_enabled = TRUE');
      } else {
        // 2FA is disabled in two_factor_auth, update users table
        await pool.query(
          'UPDATE users SET two_factor_enabled = FALSE WHERE id = ?',
          [admin.id]
        );
        console.log('✅ Updated users.two_factor_enabled = FALSE');
      }
    } else {
      console.log('✅ Database is consistent');
    }

    // Show final status
    const [finalUser] = await pool.query(
      'SELECT two_factor_enabled FROM users WHERE id = ?',
      [admin.id]
    );

    console.log('\n🎯 Final Status:');
    console.log(`  - users.two_factor_enabled: ${finalUser[0].two_factor_enabled}`);
    console.log(`  - two_factor_auth.is_enabled: ${twoFactorEnabled}`);

  } catch (error) {
    console.error('❌ Error checking 2FA status:', error);
  } finally {
    await pool.end();
  }
}

check2FAStatus(); 