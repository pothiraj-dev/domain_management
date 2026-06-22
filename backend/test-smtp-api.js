const api = require('./app'); // This won't work directly, but let's create a simple test

// Simple test to check if the SMTP settings table exists and has data
const { pool } = require('./config/database');

async function testSmtpSettings() {
  try {
    console.log('Testing SMTP settings...');
    
    // Test 1: Check if table exists
    const [tables] = await pool.query('SHOW TABLES LIKE "smtp_settings"');
    if (tables.length === 0) {
      console.log('❌ SMTP settings table does not exist');
      return;
    }
    console.log('✅ SMTP settings table exists');
    
    // Test 2: Check if there are any settings
    const [settings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings');
    console.log(`✅ Found ${settings[0].count} SMTP settings records`);
    
    // Test 3: Get active settings
    const [activeSettings] = await pool.query('SELECT * FROM smtp_settings WHERE is_active = TRUE');
    if (activeSettings.length > 0) {
      console.log('✅ Active SMTP settings found:');
      console.log(`   Server: ${activeSettings[0].smtp_server}`);
      console.log(`   Port: ${activeSettings[0].smtp_port}`);
      console.log(`   Username: ${activeSettings[0].smtp_username}`);
      console.log(`   From Email: ${activeSettings[0].from_email}`);
      console.log(`   To Email: ${activeSettings[0].to_email}`);
    } else {
      console.log('⚠️  No active SMTP settings found');
    }
    
    // Test 4: Check permissions for settings module
    const [permissions] = await pool.query(`
      SELECT rp.*, r.name as role_name 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE rp.module = 'settings'
    `);
    
    if (permissions.length > 0) {
      console.log('✅ Settings permissions found:');
      permissions.forEach(perm => {
        console.log(`   Role: ${perm.role_name}, Permission: ${perm.permission}`);
      });
    } else {
      console.log('⚠️  No settings permissions found');
    }
    
    console.log('\n🎉 SMTP settings test completed successfully!');
    
  } catch (error) {
    console.error('❌ Error testing SMTP settings:', error);
  } finally {
    process.exit(0);
  }
}

testSmtpSettings(); 