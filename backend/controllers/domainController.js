const { pool } = require('../config/database');
const { logActivity } = require('../utils/logUtil');
const { sendDomainExpiryNotification } = require('../utils/emailUtils');

const domainController = {
  getAllDomains: async (req, res) => {
    try {
      const [domains] = await pool.query(`
        SELECT d.*, o.name as organization_name, r.name as registrar_name
        FROM domains d 
        LEFT JOIN organizations o ON d.organization_id = o.id 
        LEFT JOIN registrars r ON d.registrar_id = r.id
        ORDER BY d.expiry_date ASC
      `);
      res.json(domains);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch domains' });
    }
  },

  getDomainById: async (req, res) => {
    try {
      const [domains] = await pool.query('SELECT * FROM domains WHERE id = ?', [req.params.id]);
      if (domains.length === 0) return res.status(404).json({ message: 'Domain not found' });
      res.json(domains[0]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch domain' });
    }
  },

  createDomain: async (req, res) => {
    try {
      console.log('=== CREATE DOMAIN START ===');
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('User:', req.user);
      console.log('Headers:', req.headers);
      
      const { domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id } = req.body;
      const { id: userId, name: userName } = req.user;

      console.log('Extracted user info:', { userId, userName });

      // Validate required fields
      if (!domain_name || !purchase_date || !expiry_date) {
        console.log('Validation failed - missing required fields');
        return res.status(400).json({ error: 'Domain name, purchase date, and expiry date are required' });
      }

      // Handle null/undefined values
      const safeRegistrarId = registrar_id || null;
      const safeOrderId = order_id || null;
      const safeInvoiceNumber = invoice_number || null;
      const safeAutoRenew = auto_renew || false;
      const safeStatus = status || 'active';
      const safeNotes = notes || null;
      const safeOrganizationId = organization_id || null;

      console.log('Processed data:', {
        domain_name, purchase_date, expiry_date, 
        safeRegistrarId, safeOrderId, safeInvoiceNumber, 
        safeAutoRenew, safeStatus, safeNotes, safeOrganizationId
      });

      console.log('About to execute INSERT query...');
      const [result] = await pool.query(
        'INSERT INTO domains (domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [domain_name, purchase_date, expiry_date, safeRegistrarId, safeOrderId, safeInvoiceNumber, safeAutoRenew, safeStatus, safeNotes, safeOrganizationId]
      );
      
      console.log('Insert result:', result);
      const newDomainId = result.insertId;
      
      console.log('About to log activity...');
      await logActivity('domain', newDomainId, 'create', userId, userName, `Domain "${domain_name}" created.`);
      console.log('Activity logged successfully');
      
      console.log('About to fetch the new domain...');
      const [newDomain] = await pool.query('SELECT * FROM domains WHERE id = ?', [newDomainId]);
      console.log('Fetched new domain:', newDomain[0]);
      console.log('=== CREATE DOMAIN SUCCESS ===');
      res.status(201).json(newDomain[0]);
    } catch (error) {
      console.error('=== CREATE DOMAIN ERROR ===');
      console.error('Error details:', error);
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error sql:', error.sql);
      console.error('Error stack:', error.stack);
      res.status(500).json({ error: 'Failed to create domain', details: error.message });
    }
  },

  updateDomain: async (req, res) => {
    try {
      console.log('=== UPDATE DOMAIN START ===');
      console.log('Request params:', req.params);
      console.log('Request body:', JSON.stringify(req.body, null, 2));
      console.log('User:', req.user);
      
      const { id } = req.params;
      const { domain_name, purchase_date, expiry_date, registrar_id, order_id, invoice_number, auto_renew, status, notes, organization_id } = req.body;
      const { id: userId, name: userName } = req.user;

      // Validate required fields
      if (!domain_name || !purchase_date || !expiry_date) {
        console.log('Validation failed - missing required fields');
        return res.status(400).json({ error: 'Domain name, purchase date, and expiry date are required' });
      }

      const [existing] = await pool.query('SELECT * FROM domains WHERE id = ?', [id]);
      if (existing.length === 0) {
        console.log('Domain not found with ID:', id);
        return res.status(404).json({ message: 'Domain not found.' });
      }
      const oldDomain = existing[0];
      console.log('Existing domain:', oldDomain);

      // Handle null/undefined values for comparison
      const safeRegistrarId = registrar_id || null;
      const safeOrderId = order_id || null;
      const safeInvoiceNumber = invoice_number || null;
      const safeAutoRenew = auto_renew || false;
      const safeStatus = status || 'active';
      const safeNotes = notes || null;
      const safeOrganizationId = organization_id || null;

      console.log('Processed data:', {
        domain_name, purchase_date, expiry_date, 
        safeRegistrarId, safeOrderId, safeInvoiceNumber, 
        safeAutoRenew, safeStatus, safeNotes, safeOrganizationId
      });

      const changes = [];
      if (oldDomain.domain_name !== domain_name) changes.push({ field: 'Domain Name', old: oldDomain.domain_name, new: domain_name });
      if (new Date(oldDomain.purchase_date).getTime() !== new Date(purchase_date).getTime()) changes.push({ field: 'Purchase Date', old: oldDomain.purchase_date, new: purchase_date });
      if (new Date(oldDomain.expiry_date).getTime() !== new Date(expiry_date).getTime()) changes.push({ field: 'Expiry Date', old: oldDomain.expiry_date, new: expiry_date });
      if (oldDomain.registrar_id != safeRegistrarId) changes.push({ field: 'Registrar ID', old: oldDomain.registrar_id, new: safeRegistrarId });
      if (oldDomain.order_id !== safeOrderId) changes.push({ field: 'Order ID', old: oldDomain.order_id, new: safeOrderId });
      if (oldDomain.invoice_number !== safeInvoiceNumber) changes.push({ field: 'Invoice Number', old: oldDomain.invoice_number, new: safeInvoiceNumber });
      if (oldDomain.auto_renew != safeAutoRenew) changes.push({ field: 'Auto Renew', old: oldDomain.auto_renew, new: safeAutoRenew });
      if (oldDomain.status !== safeStatus) changes.push({ field: 'Status', old: oldDomain.status, new: safeStatus });
      if (oldDomain.notes !== safeNotes) changes.push({ field: 'Notes', old: oldDomain.notes, new: safeNotes });
      if (oldDomain.organization_id != safeOrganizationId) changes.push({ field: 'Organization ID', old: oldDomain.organization_id, new: safeOrganizationId });

      console.log('Changes detected:', changes);

      if (changes.length > 0) {
        console.log('Executing UPDATE query...');
        const [updateResult] = await pool.query(
          'UPDATE domains SET domain_name = ?, purchase_date = ?, expiry_date = ?, registrar_id = ?, order_id = ?, invoice_number = ?, auto_renew = ?, status = ?, notes = ?, organization_id = ? WHERE id = ?',
          [domain_name, purchase_date, expiry_date, safeRegistrarId, safeOrderId, safeInvoiceNumber, safeAutoRenew, safeStatus, safeNotes, safeOrganizationId, id]
        );
        console.log('Update result:', updateResult);
        
        console.log('Logging activity...');
        await logActivity('domain', id, 'update', userId, userName, JSON.stringify(changes));
        console.log('Activity logged successfully');
      } else {
        console.log('No changes detected, skipping update');
      }

      const [updatedDomain] = await pool.query('SELECT * FROM domains WHERE id = ?', [id]);
      console.log('=== UPDATE DOMAIN SUCCESS ===');
      res.json(updatedDomain[0]);
    } catch (error) {
      console.error('=== UPDATE DOMAIN ERROR ===');
      console.error('Error details:', error);
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error sql:', error.sql);
      console.error('Error stack:', error.stack);
      res.status(500).json({ error: 'Failed to update domain', details: error.message });
    }
  },

  deleteDomain: async (req, res) => {
    try {
      const { id } = req.params;
      const { id: userId, name: userName } = req.user;
      const [domain] = await pool.query('SELECT domain_name FROM domains WHERE id = ?', [id]);
      if (domain.length === 0) return res.status(404).json({ message: 'Domain not found' });
      
      await pool.query('DELETE FROM domains WHERE id = ?', [id]);
      await logActivity('domain', id, 'delete', userId, userName, `Domain "${domain[0].domain_name}" deleted.`);
      res.json({ message: 'Domain deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete domain' });
    }
  },
  
  getDomainHistory: async (req, res) => {
    const { id } = req.params;
    try {
      const [history] = await pool.query(
        "SELECT * FROM activity_logs WHERE entity_type = 'domain' AND entity_id = ? ORDER BY created_at DESC",
        [id]
      );
      res.json(history);
    } catch (error) {
      console.error('Error fetching domain history:', error);
      res.status(500).json({ message: 'Error fetching domain history' });
    }
  },

  sendExpiryNotifications: async (req, res) => {
    try {
      const { expiringDomains, expiredDomains } = req.body;
      const { id: userId, name: userName } = req.user;

      let emailSent = false;

      // Send expiring domains notification
      if (expiringDomains && expiringDomains.length > 0) {
        await sendDomainExpiryNotification(expiringDomains, 'expiring');
        emailSent = true;
      }

      // Send expired domains notification
      if (expiredDomains && expiredDomains.length > 0) {
        await sendDomainExpiryNotification(expiredDomains, 'expired');
        emailSent = true;
      }

      // Log the activity
      await logActivity('domain', null, 'email_notification', userId, userName, 
        `Manual email notification sent. Expiring: ${expiringDomains?.length || 0}, Expired: ${expiredDomains?.length || 0}`);

      res.json({ 
        success: true, 
        message: 'Email notifications sent successfully',
        expiringCount: expiringDomains?.length || 0,
        expiredCount: expiredDomains?.length || 0
      });

    } catch (error) {
      console.error('Error sending expiry notifications:', error);
      
      let errorMessage = 'Failed to send email notifications';
      let errorDetails = error.message;

      // Provide specific error messages for common SMTP issues
      if (error.code === 'ECONNREFUSED') {
        errorMessage = 'SMTP Connection Error';
        errorDetails = 'Unable to connect to email server. Please check your email configuration.';
      } else if (error.code === 'EAUTH') {
        errorMessage = 'SMTP Authentication Error';
        errorDetails = 'Invalid email credentials. Please check your email username and password.';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'SMTP Timeout Error';
        errorDetails = 'Email server connection timed out. Please try again later.';
      } else if (error.message?.includes('SMTP')) {
        errorMessage = 'SMTP Error';
        errorDetails = error.message;
      } else if (error.message?.includes('Invalid login')) {
        errorMessage = 'Email Authentication Failed';
        errorDetails = 'Invalid email username or password. Please check your credentials.';
      } else if (error.message?.includes('Username and Password not accepted')) {
        errorMessage = 'Email Authentication Failed';
        errorDetails = 'Username and password not accepted by the email server.';
      }

      res.status(500).json({ 
        success: false, 
        error: errorMessage,
        details: errorDetails
      });
    }
  },

  // Send domain details via email
  sendDomainDetailsEmail: async (req, res) => {
    try {
      const { domainId, emailAddress } = req.body;
      
      if (!domainId || !emailAddress) {
        return res.status(400).json({ message: 'Domain ID and email address are required' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailAddress)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      // Get domain details with organization and registrar info
      const [domains] = await pool.query(`
        SELECT d.*, o.name as organization_name, r.name as registrar_name
        FROM domains d
        LEFT JOIN organizations o ON d.organization_id = o.id
        LEFT JOIN registrars r ON d.registrar_id = r.id
        WHERE d.id = ?
      `, [domainId]);

      if (domains.length === 0) {
        return res.status(404).json({ message: 'Domain not found' });
      }

      const domain = domains[0];

      // Get SMTP settings using the email utility function
      const { getSmtpSettings } = require('../utils/emailUtils');
      const smtpSettings = await getSmtpSettings();

      // Create transporter
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: smtpSettings.smtp_server,
        port: smtpSettings.smtp_port,
        secure: smtpSettings.smtp_port === 465,
        auth: {
          user: smtpSettings.smtp_username,
          pass: smtpSettings.smtp_password,
        },
        tls: {
          rejectUnauthorized: false
        },
        // Add timeout settings
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 10000,   // 10 seconds
        socketTimeout: 10000      // 10 seconds
      });

      // Test connection before sending
      await transporter.verify();

      // Calculate days remaining
      const today = new Date();
      const expiryDate = new Date(domain.expiry_date);
      const diffTime = expiryDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const daysRemaining = diffDays >= 0 ? diffDays : 'Expired';
      const isExpired = diffDays < 0;

      // Create email content based on domain status
      let htmlContent;
      let emailSubject;

      if (isExpired) {
        // Expired domain format
        emailSubject = `🚨 URGENT: Domain Has Expired - ${domain.domain_name}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc3545; border-bottom: 2px solid #dc3545; padding-bottom: 10px;">
              🚨 URGENT: Domain Has Expired
            </h2>
            
            <p style="color: #333; font-size: 16px;">
              The following domain has expired and requires immediate attention:
            </p>
            
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <thead>
                <tr style="background-color: #f8f9fa;">
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Domain Name</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Organization</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Expiry Date</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="border: 1px solid #ddd; padding: 12px;">${domain.domain_name}</td>
                  <td style="border: 1px solid #ddd; padding: 12px;">${domain.organization_name || 'No Organization'}</td>
                  <td style="border: 1px solid #ddd; padding: 12px;">${new Date(domain.expiry_date).toLocaleDateString()}</td>
                  <td style="border: 1px solid #ddd; padding: 12px; color: #dc3545; font-weight: bold;">EXPIRED</td>
                </tr>
              </tbody>
            </table>
            
            <p style="color: #666; font-size: 14px;">
              <strong>URGENT ACTION REQUIRED:</strong> This domain needs immediate renewal to restore service.
            </p>
            
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin-top: 20px;">
              <p style="margin: 0; color: #721c24;">
                <strong>Warning:</strong> Expired domains may result in service downtime and potential data loss.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 12px;">
              <p>Sent on: ${new Date().toLocaleString()}</p>
            </div>
          </div>
        `;
      } else {
        // Expiring domain format (existing format)
        emailSubject = `⚠️ Domain Expiry Alert - ${domain.domain_name}`;
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ff6b35; border-bottom: 2px solid #ff6b35; padding-bottom: 10px;">
              ⚠️ Domain Expiry Alert
            </h2>
            
            <p style="color: #333; font-size: 16px;">
              The following domain is expiring within the next 30 days and requires immediate attention:
            </p>
            
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <thead>
                <tr style="background-color: #f8f9fa;">
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Domain Name</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Organization</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Expiry Date</th>
                  <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Days Remaining</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="border: 1px solid #ddd; padding: 12px;">${domain.domain_name}</td>
                  <td style="border: 1px solid #ddd; padding: 12px;">${domain.organization_name || 'No Organization'}</td>
                  <td style="border: 1px solid #ddd; padding: 12px;">${new Date(domain.expiry_date).toLocaleDateString()}</td>
                  <td style="border: 1px solid #ddd; padding: 12px; color: #ff6b35; font-weight: bold;">
                    ${daysRemaining} days
                  </td>
                </tr>
              </tbody>
            </table>
            
            <p style="color: #666; font-size: 14px;">
              Please take immediate action to renew this domain to avoid service interruption.
            </p>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin-top: 20px;">
              <p style="margin: 0; color: #856404;">
                <strong>Note:</strong> This is an automated notification. Please log into the Domain Management Portal to manage this domain.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 12px;">
              <p>Sent on: ${new Date().toLocaleString()}</p>
            </div>
          </div>
        `;
      }

      // Send email
      const mailOptions = {
        from: smtpSettings.from_email,
        to: emailAddress,
        subject: emailSubject,
        html: htmlContent
      };

      const info = await transporter.sendMail(mailOptions);
      
      // Log the activity
      await pool.query(
        'INSERT INTO activity_logs (entity_type, entity_id, action, user_id, user_name, details) VALUES (?, ?, ?, ?, ?, ?)',
        ['domain', domainId, 'email_sent', req.user?.id, req.user?.name, `Domain details sent to ${emailAddress}`]
      );

      res.json({ 
        message: 'Domain details sent successfully!',
        messageId: info.messageId
      });

    } catch (error) {
      console.error('Error sending domain details email:', error);
      
      let errorMessage = 'Failed to send domain details email';
      let errorDetails = error.message;

      // Provide specific error messages for common SMTP issues
      if (error.code === 'ECONNREFUSED') {
        errorMessage = 'SMTP Connection Error';
        errorDetails = 'Unable to connect to email server. Please check your email configuration.';
      } else if (error.code === 'EAUTH') {
        errorMessage = 'SMTP Authentication Error';
        errorDetails = 'Invalid email credentials. Please check your email username and password.';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'SMTP Timeout Error';
        errorDetails = 'Email server connection timed out. Please try again later.';
      } else if (error.message?.includes('SMTP')) {
        errorMessage = 'SMTP Error';
        errorDetails = error.message;
      } else if (error.message?.includes('Invalid login')) {
        errorMessage = 'Email Authentication Failed';
        errorDetails = 'Invalid email username or password. Please check your credentials.';
      } else if (error.message?.includes('Username and Password not accepted')) {
        errorMessage = 'Email Authentication Failed';
        errorDetails = 'Username and password not accepted by the email server.';
      } else if (error.message?.includes('No SMTP settings configured')) {
        errorMessage = 'SMTP Not Configured';
        errorDetails = 'Please configure SMTP settings in the admin panel before sending emails.';
      }

      res.status(500).json({ 
        message: errorMessage,
        details: errorDetails
      });
    }
  },
};

module.exports = domainController; 