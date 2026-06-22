const { pool } = require('./config/database');

async function checkSmtpStatus() {
  try {
    console.log('🔍 Checking SMTP Configuration Status...\n');
    
    // Check if smtp_settings table exists
    const [tables] = await pool.query("SHOW TABLES LIKE 'smtp_settings'");
    if (tables.length === 0) {
      console.log('❌ SMTP settings table does not exist');
      return;
    }
    
    // Check for active SMTP settings
    const [settings] = await pool.query(
      'SELECT id, smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email, is_active, created_at FROM smtp_settings WHERE is_active = TRUE ORDER BY id DESC'
    );
    
    if (settings.length === 0) {
      console.log('❌ No active SMTP settings found');
      console.log('\n💡 To fix this, run: node setup-smtp-config.js');
      return;
    }
    
    console.log(`✅ Found ${settings.length} active SMTP configuration(s):\n`);
    
    settings.forEach((setting, index) => {
      console.log(`Configuration ${index + 1}:`);
      console.log(`  ID: ${setting.id}`);
      console.log(`  Server: ${setting.smtp_server}`);
      console.log(`  Port: ${setting.smtp_port}`);
      console.log(`  Username: ${setting.smtp_username ? '[ENCRYPTED]' : 'Not set'}`);
      console.log(`  Password: ${setting.smtp_password ? '[ENCRYPTED]' : 'Not set'}`);
      console.log(`  From Email: ${setting.from_email}`);
      console.log(`  To Email: ${setting.to_email}`);
      console.log(`  Active: ${setting.is_active ? 'Yes' : 'No'}`);
      console.log(`  Created: ${setting.created_at}`);
      console.log('');
    });
    
    // Check for any inactive settings
    const [inactiveSettings] = await pool.query(
      'SELECT COUNT(*) as count FROM smtp_settings WHERE is_active = FALSE'
    );
    
    if (inactiveSettings[0].count > 0) {
      console.log(`ℹ️  There are ${inactiveSettings[0].count} inactive SMTP configurations`);
    }
    
  } catch (error) {
    console.error('❌ Error checking SMTP status:', error.message);
  } finally {
    process.exit(0);
  }
}

checkSmtpStatus(); 