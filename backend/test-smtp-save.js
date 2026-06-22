const axios = require('axios');
const { pool } = require('./config/database');

const BASE_URL = 'http://localhost:5000/api';

// Test data
const testSmtpData = {
  smtp_server: 'smtp.gmail.com',
  smtp_port: 587,
  smtp_username: 'test@gmail.com',
  smtp_password: 'test-password',
  from_email: 'test@gmail.com',
  to_email: 'admin@test.com'
};

async function testSmtpSave() {
  console.log('🧪 Testing SMTP Save and Email Functionality...\n');

  try {
    // 1. Test database connection
    console.log('1. Testing database connection...');
    const [dbTest] = await pool.query('SELECT 1 as test');
    console.log('✅ Database connection successful');

    // 2. Check SMTP table structure
    console.log('\n2. Checking SMTP table structure...');
    const [tableInfo] = await pool.query('DESCRIBE smtp_settings');
    console.log('✅ SMTP table structure:');
    tableInfo.forEach(col => {
      console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? '(NOT NULL)' : ''}`);
    });

    // 3. Check existing SMTP settings
    console.log('\n3. Checking existing SMTP settings...');
    const [existingSettings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings');
    console.log(`✅ Found ${existingSettings[0].count} SMTP settings records`);

    // 4. Test API endpoints (without authentication for now)
    console.log('\n4. Testing API endpoints...');
    
    // Test GET endpoint
    try {
      const getResponse = await axios.get(`${BASE_URL}/smtp-settings`);
      console.log('✅ GET /smtp-settings endpoint working');
      console.log('   Response:', getResponse.data);
    } catch (error) {
      console.log('❌ GET /smtp-settings failed:', error.response?.data || error.message);
    }

    // Test POST endpoint (save)
    try {
      const saveResponse = await axios.post(`${BASE_URL}/smtp-settings`, testSmtpData);
      console.log('✅ POST /smtp-settings endpoint working');
      console.log('   Response:', saveResponse.data);
    } catch (error) {
      console.log('❌ POST /smtp-settings failed:', error.response?.data || error.message);
    }

    // Test POST endpoint (test)
    try {
      const testResponse = await axios.post(`${BASE_URL}/smtp-settings/test`, testSmtpData);
      console.log('✅ POST /smtp-settings/test endpoint working');
      console.log('   Response:', testResponse.data);
    } catch (error) {
      console.log('❌ POST /smtp-settings/test failed:', error.response?.data || error.message);
    }

    // 5. Test direct database save
    console.log('\n5. Testing direct database save...');
    try {
      // Deactivate existing settings
      await pool.query('UPDATE smtp_settings SET is_active = FALSE');
      
      // Insert new settings
      const [result] = await pool.query(
        'INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) VALUES (?, ?, ?, ?, ?, ?)',
        [testSmtpData.smtp_server, testSmtpData.smtp_port, testSmtpData.smtp_username, testSmtpData.smtp_password, testSmtpData.from_email, testSmtpData.to_email]
      );
      
      console.log('✅ Direct database save successful');
      console.log(`   Inserted ID: ${result.insertId}`);
      
      // Verify the save
      const [savedSettings] = await pool.query('SELECT * FROM smtp_settings WHERE id = ?', [result.insertId]);
      console.log('   Saved data:', {
        id: savedSettings[0].id,
        smtp_server: savedSettings[0].smtp_server,
        smtp_port: savedSettings[0].smtp_port,
        smtp_username: savedSettings[0].smtp_username,
        from_email: savedSettings[0].from_email,
        to_email: savedSettings[0].to_email,
        is_active: savedSettings[0].is_active
      });
      
    } catch (error) {
      console.log('❌ Direct database save failed:', error.message);
    }

    // 6. Test email sending functionality
    console.log('\n6. Testing email sending functionality...');
    try {
      const { sendTestEmail } = require('./utils/emailUtils');
      const emailResult = await sendTestEmail();
      console.log('✅ Email sending test successful');
      console.log('   Result:', emailResult);
    } catch (error) {
      console.log('❌ Email sending test failed:', error.message);
    }

    console.log('\n🎉 SMTP functionality test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await pool.end();
  }
}

testSmtpSave(); 