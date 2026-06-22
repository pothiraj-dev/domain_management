const cron = require('node-cron');
const { sendDomainExpiryNotification, getExpiringDomains, getExpiredDomains } = require('../utils/emailUtils');
const { pool } = require('../config/database');

// Schedule the cron job to run daily at 9:00 AM
const scheduleDomainExpiryNotifications = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('Running daily domain expiry notification check...');
    
    try {
      // Get expiring domains (within 30 days)
      const expiringDomains = await getExpiringDomains(pool);
      
      // Get expired domains
      const expiredDomains = await getExpiredDomains(pool);
      
      // Send notifications if there are domains to report
      if (expiringDomains.length > 0) {
        console.log(`Found ${expiringDomains.length} domains expiring soon`);
        await sendDomainExpiryNotification(expiringDomains, 'expiring');
      }
      
      if (expiredDomains.length > 0) {
        console.log(`Found ${expiredDomains.length} expired domains`);
        await sendDomainExpiryNotification(expiredDomains, 'expired');
      }
      
      if (expiringDomains.length === 0 && expiredDomains.length === 0) {
        console.log('No domain expiry notifications to send');
      }
      
      console.log('Domain expiry notification check completed successfully');
      
    } catch (error) {
      console.error('Error in domain expiry notification check:', error);
    }
  });
};

module.exports = scheduleDomainExpiryNotifications; 