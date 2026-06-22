const { troubleshootSmtpConnection, getSmtpSettings } = require('./utils/emailUtils');

async function testSmtpTroubleshooting() {
  console.log('🔧 SMTP Troubleshooting Tool');
  console.log('============================\n');

  try {
    // Get current SMTP settings
    console.log('📋 Fetching current SMTP settings...');
    const smtpSettings = await getSmtpSettings();
    
    console.log('Current Configuration:');
    console.log(`  Server: ${smtpSettings.smtp_server}`);
    console.log(`  Port: ${smtpSettings.smtp_port}`);
    console.log(`  Username: ${smtpSettings.smtp_username}`);
    console.log(`  From Email: ${smtpSettings.from_email}`);
    console.log(`  To Email: ${smtpSettings.to_email}`);
    console.log('');

    // Run comprehensive troubleshooting
    console.log('🔍 Running SMTP troubleshooting tests...\n');
    const results = await troubleshootSmtpConnection(smtpSettings);

    // Display results
    console.log('📊 Troubleshooting Results:');
    console.log('==========================');
    console.log(`Connection Test: ${results.connectionTest ? '✅ PASSED' : '❌ FAILED'}`);
    console.log(`Authentication Test: ${results.authenticationTest ? '✅ PASSED' : '❌ FAILED'}`);
    console.log(`Send Test: ${results.sendTest ? '✅ PASSED' : '❌ FAILED'}`);

    if (results.messageId) {
      console.log(`Message ID: ${results.messageId}`);
    }

    console.log('');

    // Display errors if any
    if (results.errors.length > 0) {
      console.log('❌ Errors Found:');
      console.log('================');
      results.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
      console.log('');
    }

    // Display recommendations
    console.log('💡 Recommendations:');
    console.log('===================');
    results.recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`);
    });

    console.log('');

    // Overall status
    if (results.connectionTest && results.authenticationTest && results.sendTest) {
      console.log('🎉 SUCCESS: All SMTP tests passed! Your email configuration is working correctly.');
    } else {
      console.log('⚠️  ISSUES DETECTED: Some SMTP tests failed. Please review the recommendations above.');
    }

    // Common SMTP provider settings
    console.log('\n📚 Common SMTP Provider Settings:');
    console.log('==================================');
    console.log('Gmail:');
    console.log('  Server: smtp.gmail.com');
    console.log('  Port: 587 (TLS) or 465 (SSL)');
    console.log('  Note: Requires app-specific password if 2FA is enabled');
    console.log('');
    console.log('Outlook/Hotmail:');
    console.log('  Server: smtp-mail.outlook.com');
    console.log('  Port: 587 (TLS)');
    console.log('');
    console.log('Yahoo:');
    console.log('  Server: smtp.mail.yahoo.com');
    console.log('  Port: 587 (TLS) or 465 (SSL)');
    console.log('  Note: Requires app-specific password');
    console.log('');
    console.log('Office 365:');
    console.log('  Server: smtp.office365.com');
    console.log('  Port: 587 (TLS)');
    console.log('');

  } catch (error) {
    console.error('❌ Error during troubleshooting:', error.message);
    
    if (error.message.includes('No SMTP settings configured')) {
      console.log('\n💡 Solution: Configure SMTP settings in the admin panel first.');
      console.log('   Go to Admin Settings > SMTP Configuration');
    } else if (error.message.includes('Failed to fetch SMTP settings')) {
      console.log('\n💡 Solution: Check database connection and SMTP settings table.');
    }
  }
}

// Run the troubleshooting
testSmtpTroubleshooting().catch(console.error); 