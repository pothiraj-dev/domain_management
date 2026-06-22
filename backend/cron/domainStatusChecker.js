const cron = require('node-cron');
const { updateDomainStatuses } = require('../utils/domainUtils');

// Schedule the cron job to run daily at midnight
const scheduleDomainStatusCheck = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running daily domain status check...');
    try {
      await updateDomainStatuses();
      console.log('Domain status check completed successfully');
    } catch (error) {
      console.error('Error in domain status check:', error);
    }
  });
};

module.exports = scheduleDomainStatusCheck; 