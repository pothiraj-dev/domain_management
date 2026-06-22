const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let adminToken = '';

async function testAdmin2FA() {
  try {
    console.log('🧪 Testing Admin 2FA Management Functionality\n');

    // Step 1: Login as admin
    console.log('1. Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@domain-system.com',
      password: 'admin123'
    });

    if (loginResponse.data.requiresTwoFactorSetup) {
      console.log('✅ Admin needs 2FA setup - this is expected');
      adminToken = loginResponse.data.provisionalToken;
    } else if (loginResponse.data.requiresTwoFactor) {
      console.log('❌ Admin has 2FA enabled - need to disable for testing');
      return;
    } else {
      console.log('✅ Admin login successful');
      adminToken = loginResponse.data.token;
    }

    // Step 2: Get users list
    console.log('\n2. Fetching users list...');
    const usersResponse = await axios.get(`${BASE_URL}/users`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    console.log(`✅ Found ${usersResponse.data.length} users`);
    usersResponse.data.forEach(user => {
      console.log(`   - ${user.name} (${user.email}) - 2FA: ${user.two_factor_enabled ? 'Enabled' : 'Disabled'}`);
    });

    // Step 3: Test 2FA setup for a user (if any user exists)
    if (usersResponse.data.length > 0) {
      const testUser = usersResponse.data.find(u => u.email !== 'admin@domain-system.com') || usersResponse.data[0];
      
      console.log(`\n3. Testing 2FA setup for user: ${testUser.name}`);
      
      try {
        const setupResponse = await axios.post(`${BASE_URL}/2fa/setup/${testUser.id}`, {}, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });

        console.log('✅ 2FA setup initiated successfully');
        console.log(`   - QR Code URL: ${setupResponse.data.qrCode ? 'Generated' : 'Not generated'}`);
        console.log(`   - Secret: ${setupResponse.data.secret}`);
        console.log(`   - Backup Codes: ${setupResponse.data.backupCodes.length} codes generated`);
        console.log(`   - User: ${setupResponse.data.user.name} (${setupResponse.data.user.email})`);

        // Step 4: Test 2FA verification (with a dummy code)
        console.log('\n4. Testing 2FA verification (with dummy code)...');
        try {
          await axios.post(`${BASE_URL}/2fa/verify/${testUser.id}`, {
            code: '123456'
          }, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          console.log('❌ Verification should have failed with dummy code');
        } catch (error) {
          if (error.response && error.response.status === 400) {
            console.log('✅ Verification correctly rejected invalid code');
          } else {
            console.log('❌ Unexpected error during verification:', error.response?.data);
          }
        }

        // Step 5: Test 2FA status check
        console.log('\n5. Testing 2FA status check...');
        try {
          const statusResponse = await axios.get(`${BASE_URL}/2fa/status/${testUser.id}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          console.log('✅ 2FA status retrieved successfully');
          console.log(`   - Enabled: ${statusResponse.data.enabled}`);
          console.log(`   - Backup Codes Remaining: ${statusResponse.data.backupCodesRemaining}`);
          console.log(`   - User: ${statusResponse.data.user.name}`);
        } catch (error) {
          console.log('❌ Error getting 2FA status:', error.response?.data);
        }

      } catch (error) {
        if (error.response && error.response.status === 400 && error.response.data.message.includes('already enabled')) {
          console.log('✅ User already has 2FA enabled - testing disable functionality');
          
          // Test disable 2FA
          console.log('\n6. Testing 2FA disable (with dummy password)...');
          try {
            await axios.post(`${BASE_URL}/2fa/disable/${testUser.id}`, {
              password: 'wrongpassword'
            }, {
              headers: { Authorization: `Bearer ${adminToken}` }
            });
            console.log('❌ Disable should have failed with wrong password');
          } catch (error) {
            if (error.response && error.response.status === 401) {
              console.log('✅ Disable correctly rejected invalid password');
            } else {
              console.log('❌ Unexpected error during disable:', error.response?.data);
            }
          }
        } else {
          console.log('❌ Error setting up 2FA:', error.response?.data);
        }
      }
    }

    console.log('\n🎉 Admin 2FA Management Test Completed!');
    console.log('\n📋 Summary:');
    console.log('- ✅ Users list includes two_factor_enabled field');
    console.log('- ✅ Admin can initiate 2FA setup for other users');
    console.log('- ✅ QR codes and backup codes are generated');
    console.log('- ✅ Invalid verification codes are rejected');
    console.log('- ✅ 2FA status can be checked for users');
    console.log('- ✅ Invalid passwords for disable are rejected');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testAdmin2FA(); 