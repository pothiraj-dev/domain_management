const { pool } = require('./config/database');
const { generateJwtToken, verifyJwtToken } = require('./utils/securityUtils');

async function test2FASetup() {
  try {
    console.log('🔍 Testing 2FA Setup...\n');

    // 1. Check if admin user exists
    console.log('1. Checking admin user...');
    const [users] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE email = ?',
      ['admin@domain-system.com']
    );

    if (users.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }

    const user = users[0];
    console.log('✅ Admin user found:', user.name, `(${user.email})`);

    // 2. Check if 2FA is already enabled
    console.log('\n2. Checking 2FA status...');
    const [twoFactorRows] = await pool.query(
      'SELECT is_enabled FROM two_factor_auth WHERE user_id = ?',
      [user.id]
    );

    if (twoFactorRows.length > 0 && twoFactorRows[0].is_enabled) {
      console.log('❌ 2FA is already enabled for this user');
      return;
    }

    console.log('✅ 2FA is not enabled, can proceed with setup');

    // 3. Generate provisional token
    console.log('\n3. Generating provisional token...');
    const provisionalToken = generateJwtToken({
      id: user.id,
      email: user.email,
      role: user.role,
      provisional: true
    }, '10m');

    console.log('✅ Provisional token generated');

    // 4. Verify the token
    console.log('\n4. Verifying provisional token...');
    const decoded = verifyJwtToken(provisionalToken);
    
    if (!decoded) {
      console.log('❌ Token verification failed');
      return;
    }

    console.log('✅ Token verified successfully');
    console.log('   - User ID:', decoded.id);
    console.log('   - Email:', decoded.email);
    console.log('   - Provisional:', decoded.provisional);

    // 5. Check database connection
    console.log('\n5. Testing database connection...');
    const [testRows] = await pool.query('SELECT 1 as test');
    console.log('✅ Database connection working');

    // 6. Check two_factor_auth table structure
    console.log('\n6. Checking two_factor_auth table...');
    const [tableInfo] = await pool.query('DESCRIBE two_factor_auth');
    console.log('✅ Table structure:');
    tableInfo.forEach(col => {
      console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });

    console.log('\n🎉 All tests passed! The 2FA setup should work.');
    console.log('\n📝 Next steps:');
    console.log('1. Start the backend server: npm start');
    console.log('2. Try logging in with admin credentials');
    console.log('3. You should be redirected to 2FA setup page');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    process.exit(0);
  }
}

test2FASetup(); 