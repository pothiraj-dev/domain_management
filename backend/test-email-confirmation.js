const { sendDomainExpiryNotification } = require('./utils/emailUtils');

// Test data for email confirmation
const testExpiringDomains = [
  {
    domain_name: 'confirmation-test.com',
    organization_name: 'Test Organization',
    expiry_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days from now
  }
];

const testExpiredDomains = [
  {
    domain_name: 'expired-confirmation.com',
    organization_name: 'Expired Org',
    expiry_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
  }
];

async function testEmailConfirmation() {
  try {
    console.log('Testing email confirmation functionality...');
    console.log('This test will show the confirmation dialog behavior.');
    console.log('Domain counts:');
    console.log(`- Expiring domains: ${testExpiringDomains.length}`);
    console.log(`- Expired domains: ${testExpiredDomains.length}`);
    
    // Simulate the confirmation process
    console.log('\n1. User clicks email icon');
    console.log('2. System checks for expiring/expired domains');
    console.log('3. Shows confirmation dialog with domain counts');
    console.log('4. User confirms to send emails');
    
    // Test expiring domains notification
    console.log('\nSending expiring domains notification...');
    await sendDomainExpiryNotification(testExpiringDomains, 'expiring');
    
    // Test expired domains notification
    console.log('Sending expired domains notification...');
    await sendDomainExpiryNotification(testExpiredDomains, 'expired');
    
    console.log('\nEmail confirmation test completed successfully!');
    console.log('Check your email inbox for the notifications.');
    
  } catch (error) {
    console.error('\n❌ Error during email confirmation test:', error.message);
    console.error('This error will be shown in the frontend error popup.');
    
    // Show what the user would see
    if (error.message.includes('SMTP Connection Error')) {
      console.log('\nUser would see: "SMTP Connection Error: Unable to connect to email server"');
    } else if (error.message.includes('SMTP Authentication Error')) {
      console.log('\nUser would see: "SMTP Authentication Error: Invalid email credentials"');
    } else if (error.message.includes('Email Authentication Failed')) {
      console.log('\nUser would see: "Email Authentication Failed: Invalid email username or password"');
    } else {
      console.log('\nUser would see:', error.message);
    }
  }
}

// Run the test
testEmailConfirmation(); 