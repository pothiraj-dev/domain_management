const pool = require('../config/database');

// Calculate domain status based on expiry date
const calculateDomainStatus = (expiryDate) => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

  if (daysUntilExpiry < 0) {
    return 'expired';
  } else if (daysUntilExpiry <= 60) {
    return 'expiring';
  }
  return 'active';
};

// Create notification for domain expiry
const createDomainNotification = async (domainId, notificationDate) => {
  try {
    // Create email notification
    await pool.query(
      'INSERT INTO domain_notifications (domain_id, notification_type, notification_date) VALUES (?, ?, ?)',
      [domainId, 'email', notificationDate]
    );

    // Create in-app notification
    await pool.query(
      'INSERT INTO domain_notifications (domain_id, notification_type, notification_date) VALUES (?, ?, ?)',
      [domainId, 'in_app', notificationDate]
    );
  } catch (error) {
    console.error('Error creating domain notification:', error);
    throw error;
  }
};

// Check and update domain statuses
const updateDomainStatuses = async () => {
  try {
    const [domains] = await pool.query('SELECT id, expiry_date FROM domains');
    
    for (const domain of domains) {
      const newStatus = calculateDomainStatus(domain.expiry_date);
      
      // Update domain status if changed
      await pool.query(
        'UPDATE domains SET status = ? WHERE id = ?',
        [newStatus, domain.id]
      );

      // If domain is expiring in 60 days, create notifications
      if (newStatus === 'expiring') {
        const notificationDate = new Date();
        await createDomainNotification(domain.id, notificationDate);
      }
    }
  } catch (error) {
    console.error('Error updating domain statuses:', error);
    throw error;
  }
};

module.exports = {
  calculateDomainStatus,
  createDomainNotification,
  updateDomainStatuses
}; 