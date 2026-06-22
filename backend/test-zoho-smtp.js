const nodemailer = require('nodemailer');

async function testZohoSmtp() {
  console.log('🧪 Testing Zoho Mail SMTP Configuration\n');
  
  // Replace these with your actual Zoho Mail credentials
  const config = {
    host: 'smtp.zoho.com',
    port: 587, // or 465 for SSL
    secure: false, // true for 465, false for other ports
    auth: {
      user: 'your-email@yourdomain.com', // Replace with your Zoho email
      pass: 'your-zoho-password' // Replace with your Zoho password
    },
    tls: {
      rejectUnauthorized: false
    }
  };

  try {
    console.log('📧 Zoho Mail Configuration:');
    console.log(`  Server: ${config.host}`);
    console.log(`  Port: ${config.port}`);
    console.log(`  Username: ${config.auth.user}`);
    console.log(`  Secure: ${config.secure}`);
    console.log('');

    // Create transporter
    const transporter = nodemailer.createTransport(config);

    // Verify connection
    console.log('🔍 Testing connection...');
    await transporter.verify();
    console.log('✅ Connection successful!');

    // Send test email
    console.log('📤 Sending test email...');
    const info = await transporter.sendMail({
      from: config.auth.user,
      to: config.auth.user, // Send to yourself for testing
      subject: 'Zoho Mail SMTP Test - Domain Management Portal',
      html: `
        <h2>Zoho Mail SMTP Test</h2>
        <p>This is a test email to verify that your Zoho Mail SMTP configuration is working correctly.</p>
        <p><strong>Server:</strong> ${config.host}:${config.port}</p>
        <p><strong>Username:</strong> ${config.auth.user}</p>
        <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <p>If you received this email, your Zoho Mail SMTP configuration is working properly!</p>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log(`Message ID: ${info.messageId}`);
    console.log('\n🎉 Zoho Mail SMTP is working correctly!');

  } catch (error) {
    console.error('❌ Zoho Mail SMTP test failed:');
    console.error(`Error: ${error.message}`);
    
    if (error.code === 'EAUTH') {
      console.log('\n💡 Authentication failed. Check:');
      console.log('- Username and password are correct');
      console.log('- SMTP is enabled in your Zoho Mail settings');
      console.log('- 2FA settings if enabled');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Connection failed. Check:');
      console.log('- Server address: smtp.zoho.com');
      console.log('- Port: 587 or 465');
      console.log('- Firewall settings');
    }
  }
}

// Run the test
testZohoSmtp().catch(console.error); 