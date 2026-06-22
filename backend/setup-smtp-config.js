const { pool } = require('./config/database');
const { encrypt } = require('./utils/securityUtils');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupSmtpConfig() {
  console.log('🔧 SMTP Configuration Setup');
  console.log('===========================\n');

  try {
    // Check if SMTP settings already exist
    const [existingSettings] = await pool.query('SELECT COUNT(*) as count FROM smtp_settings WHERE is_active = TRUE');
    
    if (existingSettings[0].count > 0) {
      console.log('⚠️  SMTP settings already exist. This will replace the current configuration.\n');
      const confirm = await question('Do you want to continue? (y/N): ');
      if (confirm.toLowerCase() !== 'y' && confirm.toLowerCase() !== 'yes') {
        console.log('Setup cancelled.');
        rl.close();
        return;
      }
    }

    console.log('📧 Email Provider Options:');
    console.log('1. Gmail');
    console.log('2. Outlook/Hotmail');
    console.log('3. Yahoo');
    console.log('4. Office 365');
    console.log('5. Custom/Other');
    console.log('');

    const providerChoice = await question('Select your email provider (1-5): ');
    
    let smtpServer, smtpPort, secure;
    
    switch (providerChoice) {
      case '1': // Gmail
        smtpServer = 'smtp.gmail.com';
        smtpPort = 587;
        secure = false;
        console.log('\n📋 Gmail Configuration:');
        console.log('Server: smtp.gmail.com');
        console.log('Port: 587 (TLS)');
        console.log('Note: If you have 2FA enabled, you need an app-specific password');
        break;
      case '2': // Outlook
        smtpServer = 'smtp-mail.outlook.com';
        smtpPort = 587;
        secure = false;
        console.log('\n📋 Outlook/Hotmail Configuration:');
        console.log('Server: smtp-mail.outlook.com');
        console.log('Port: 587 (TLS)');
        break;
      case '3': // Yahoo
        smtpServer = 'smtp.mail.yahoo.com';
        smtpPort = 587;
        secure = false;
        console.log('\n📋 Yahoo Configuration:');
        console.log('Server: smtp.mail.yahoo.com');
        console.log('Port: 587 (TLS)');
        console.log('Note: App-specific password recommended');
        break;
      case '4': // Office 365
        smtpServer = 'smtp.office365.com';
        smtpPort = 587;
        secure = false;
        console.log('\n📋 Office 365 Configuration:');
        console.log('Server: smtp.office365.com');
        console.log('Port: 587 (TLS)');
        break;
      case '5': // Custom
        smtpServer = await question('Enter SMTP server: ');
        smtpPort = parseInt(await question('Enter SMTP port: '));
        const secureChoice = await question('Use SSL? (y/N): ');
        secure = secureChoice.toLowerCase() === 'y' || secureChoice.toLowerCase() === 'yes';
        break;
      default:
        console.log('Invalid choice. Using Gmail as default.');
        smtpServer = 'smtp.gmail.com';
        smtpPort = 587;
        secure = false;
    }

    console.log('\n📝 Enter your email details:');
    const smtpUsername = await question('Email username (full email address): ');
    const smtpPassword = await question('Email password (or app-specific password): ');
    const fromEmail = await question('From email address (usually same as username): ');
    const toEmail = await question('To email address (for testing): ');

    // Validate inputs
    if (!smtpServer || !smtpPort || !smtpUsername || !smtpPassword || !fromEmail || !toEmail) {
      console.log('❌ All fields are required. Please try again.');
      rl.close();
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(fromEmail) || !emailRegex.test(toEmail)) {
      console.log('❌ Invalid email format. Please try again.');
      rl.close();
      return;
    }

    // Encrypt sensitive data
    const encryptedUsername = encrypt(smtpUsername);
    const encryptedPassword = encrypt(smtpPassword);

    // Deactivate existing settings
    await pool.query('UPDATE smtp_settings SET is_active = FALSE');

    // Insert new settings
    const [result] = await pool.query(
      'INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) VALUES (?, ?, ?, ?, ?, ?)',
      [smtpServer, smtpPort, encryptedUsername, encryptedPassword, fromEmail, toEmail]
    );

    console.log('\n✅ SMTP settings saved successfully!');
    console.log(`Configuration ID: ${result.insertId}`);
    console.log(`Server: ${smtpServer}:${smtpPort}`);
    console.log(`From: ${fromEmail}`);
    console.log(`To: ${toEmail}`);

    // Test the configuration
    console.log('\n🧪 Testing SMTP configuration...');
    const { testSmtpConnection } = require('./utils/emailUtils');
    
    const testResult = await testSmtpConnection({
      smtp_server: smtpServer,
      smtp_port: smtpPort,
      smtp_username: smtpUsername,
      smtp_password: smtpPassword,
      from_email: fromEmail,
      to_email: toEmail
    });

    if (testResult.success) {
      console.log('✅ SMTP test successful!');
      console.log(`Message ID: ${testResult.messageId}`);
      console.log('\n🎉 Your email configuration is working correctly!');
    } else {
      console.log('❌ SMTP test failed:');
      console.log(`Error: ${testResult.error}`);
      console.log('\n💡 Please check your settings and try again.');
      console.log('Common issues:');
      console.log('- Wrong username or password');
      console.log('- 2FA enabled (use app-specific password)');
      console.log('- Email provider blocks SMTP access');
      console.log('- Firewall or network restrictions');
    }

  } catch (error) {
    console.error('❌ Error setting up SMTP configuration:', error.message);
  } finally {
    rl.close();
  }
}

// Run the setup
setupSmtpConfig().catch(console.error); 