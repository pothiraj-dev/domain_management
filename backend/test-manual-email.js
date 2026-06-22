const { sendDomainExpiryNotification } = require('./utils/emailUtils');

// Test data for manual email notification
const testExpiringDomains = [
  {
    domain_name: 'manual-test.com',
    organization_name: 'Test Organization',
    expiry_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days from now
  },
  {
    domain_name: 'another-test.org',
    organization_name: 'Another Org',
    expiry_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  }
];

const testExpiredDomains = [
  {
    domain_name: 'expired-manual.com',
    organization_name: 'Expired Org',
    expiry_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
  }
];

async function testManualEmailNotifications() {
  try {
    console.log('Testing manual email notifications...');
    
    // Test expiring domains notification
    console.log('Sending manual expiring domains notification...');
    await sendDomainExpiryNotification(testExpiringDomains, 'expiring');
    
    // Test expired domains notification
    console.log('Sending manual expired domains notification...');
    await sendDomainExpiryNotification(testExpiredDomains, 'expired');
    
    console.log('Manual email notification tests completed successfully!');
    console.log('Check your email inbox for the notifications.');
    
  } catch (error) {
    console.error('Error testing manual email notifications:', error);
  }
}

// Run the test
testManualEmailNotifications(); 