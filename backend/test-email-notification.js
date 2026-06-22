const { sendDomainExpiryNotification } = require('./utils/emailUtils');

// Test data for expiring domains
const testExpiringDomains = [
  {
    domain_name: 'example.com',
    organization_name: 'Test Organization',
    expiry_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days from now
  },
  {
    domain_name: 'testdomain.org',
    organization_name: 'Another Org',
    expiry_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  }
];

// Test data for expired domains
const testExpiredDomains = [
  {
    domain_name: 'expired-domain.com',
    organization_name: 'Expired Org',
    expiry_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
  }
];

async function testEmailNotifications() {
  try {
    console.log('Testing email notifications...');
    
    // Test expiring domains notification
    console.log('Sending expiring domains notification...');
    await sendDomainExpiryNotification(testExpiringDomains, 'expiring');
    
    // Test expired domains notification
    console.log('Sending expired domains notification...');
    await sendDomainExpiryNotification(testExpiredDomains, 'expired');
    
    console.log('Email notification tests completed successfully!');
    
  } catch (error) {
    console.error('Error testing email notifications:', error);
  }
}

// Run the test
testEmailNotifications(); 