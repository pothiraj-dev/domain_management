const nodemailer = require('nodemailer');
const { pool } = require('../config/database');
const { decrypt } = require('./securityUtils');

// Get SMTP settings from database
const getSmtpSettings = async () => {
  try {
    const [settings] = await pool.query(
      'SELECT smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email FROM smtp_settings WHERE is_active = TRUE ORDER BY id DESC LIMIT 1'
    );
    
    if (settings.length === 0) {
      throw new Error('No SMTP settings configured. Please configure SMTP settings in the admin panel.');
    }
    
    const setting = settings[0];

    // Decrypt sensitive data
    const decryptedUsername = decrypt(setting.smtp_username);
    const decryptedPassword = decrypt(setting.smtp_password);

    return {
      smtp_server: setting.smtp_server,
      smtp_port: setting.smtp_port,
      smtp_username: decryptedUsername,
      smtp_password: decryptedPassword,
      from_email: setting.from_email,
      to_email: setting.to_email
    };
  } catch (error) {
    console.error('Error fetching SMTP settings:', error);
    throw new Error('Failed to fetch SMTP settings from database');
  }
};

// Test SMTP connection
const testSmtpConnection = async (smtpConfig) => {
  try {
    const transporter = nodemailer.createTransport({
      host: smtpConfig.smtp_server,
      port: smtpConfig.smtp_port,
      secure: smtpConfig.smtp_port === 465, // true for 465, false for other ports
      auth: {
        user: smtpConfig.smtp_username,
        pass: smtpConfig.smtp_password,
      },
    });

    // Verify connection
    await transporter.verify();

    // Send test email
    const info = await transporter.sendMail({
      from: smtpConfig.from_email,
      to: smtpConfig.to_email,
      subject: 'SMTP Test Email - Domain Management Portal',
      html: `
        <h2>SMTP Configuration Test</h2>
        <p>This is a test email to verify that your SMTP settings are working correctly.</p>
        <p><strong>Server:</strong> ${smtpConfig.smtp_server}:${smtpConfig.smtp_port}</p>
        <p><strong>Username:</strong> ${smtpConfig.smtp_username}</p>
        <p><strong>From:</strong> ${smtpConfig.from_email}</p>
        <p><strong>To:</strong> ${smtpConfig.to_email}</p>
        <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <p>If you received this email, your SMTP configuration is working properly!</p>
      `,
    });

    return {
      success: true,
      messageId: info.messageId
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};

// Comprehensive SMTP troubleshooting function
const troubleshootSmtpConnection = async (smtpConfig) => {
  const results = {
    connectionTest: false,
    authenticationTest: false,
    sendTest: false,
    errors: [],
    recommendations: []
  };

  try {
    console.log('Starting SMTP troubleshooting...');
    console.log('SMTP Server:', smtpConfig.smtp_server);
    console.log('SMTP Port:', smtpConfig.smtp_port);
    console.log('Username:', smtpConfig.smtp_username);
    console.log('From Email:', smtpConfig.from_email);

    // Test 1: Basic connection
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.smtp_server,
        port: smtpConfig.smtp_port,
        secure: smtpConfig.smtp_port === 465,
        auth: {
          user: smtpConfig.smtp_username,
          pass: smtpConfig.smtp_password,
        },
        tls: {
          rejectUnauthorized: false
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 10000
      });

      await transporter.verify();
      results.connectionTest = true;
      console.log('✓ Connection test passed');
    } catch (error) {
      results.errors.push(`Connection failed: ${error.message}`);
      console.log('✗ Connection test failed:', error.message);
      
      // Provide specific recommendations based on error
      if (error.code === 'ECONNREFUSED') {
        results.recommendations.push('Check if the SMTP server address is correct');
        results.recommendations.push('Verify the SMTP port number');
        results.recommendations.push('Ensure the email server is running and accessible');
      } else if (error.code === 'ETIMEDOUT') {
        results.recommendations.push('Check your internet connection');
        results.recommendations.push('The SMTP server might be slow or overloaded');
        results.recommendations.push('Try increasing timeout settings');
      } else if (error.code === 'ENOTFOUND') {
        results.recommendations.push('SMTP server hostname not found');
        results.recommendations.push('Check the SMTP server address for typos');
      }
      return results;
    }

    // Test 2: Authentication
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.smtp_server,
        port: smtpConfig.smtp_port,
        secure: smtpConfig.smtp_port === 465,
        auth: {
          user: smtpConfig.smtp_username,
          pass: smtpConfig.smtp_password,
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      // Try to authenticate
      await transporter.verify();
      results.authenticationTest = true;
      console.log('✓ Authentication test passed');
    } catch (error) {
      results.errors.push(`Authentication failed: ${error.message}`);
      console.log('✗ Authentication test failed:', error.message);
      
      if (error.code === 'EAUTH') {
        results.recommendations.push('Check your email username and password');
        results.recommendations.push('Ensure you\'re using the correct email credentials');
        results.recommendations.push('Some email providers require app-specific passwords');
        results.recommendations.push('Verify that 2FA is not blocking the connection');
      }
      return results;
    }

    // Test 3: Send test email
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.smtp_server,
        port: smtpConfig.smtp_port,
        secure: smtpConfig.smtp_port === 465,
        auth: {
          user: smtpConfig.smtp_username,
          pass: smtpConfig.smtp_password,
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      const info = await transporter.sendMail({
        from: smtpConfig.from_email,
        to: smtpConfig.to_email,
        subject: 'SMTP Troubleshooting Test - Domain Management Portal',
        html: `
          <h2>SMTP Configuration Test</h2>
          <p>This is a test email to verify that your SMTP settings are working correctly.</p>
          <p><strong>Server:</strong> ${smtpConfig.smtp_server}:${smtpConfig.smtp_port}</p>
          <p><strong>Username:</strong> ${smtpConfig.smtp_username}</p>
          <p><strong>From:</strong> ${smtpConfig.from_email}</p>
          <p><strong>To:</strong> ${smtpConfig.to_email}</p>
          <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
          <hr>
          <p>If you received this email, your SMTP configuration is working properly!</p>
        `,
      });

      results.sendTest = true;
      results.messageId = info.messageId;
      console.log('✓ Send test passed');
    } catch (error) {
      results.errors.push(`Send test failed: ${error.message}`);
      console.log('✗ Send test failed:', error.message);
      
      if (error.message?.includes('Invalid login')) {
        results.recommendations.push('Email credentials are incorrect');
        results.recommendations.push('Check username and password');
      } else if (error.message?.includes('Username and Password not accepted')) {
        results.recommendations.push('Email server rejected credentials');
        results.recommendations.push('Try using an app-specific password');
      } else if (error.message?.includes('from')) {
        results.recommendations.push('Check the "From" email address');
        results.recommendations.push('Ensure it matches your email account');
      }
    }

  } catch (error) {
    results.errors.push(`General error: ${error.message}`);
    console.log('✗ General error:', error.message);
  }

  // Add general recommendations
  if (results.connectionTest && results.authenticationTest && results.sendTest) {
    results.recommendations.push('All tests passed! Your SMTP configuration is working correctly.');
  } else {
    results.recommendations.push('Check your email provider\'s SMTP settings documentation');
    results.recommendations.push('Common SMTP ports: 587 (TLS), 465 (SSL), 25 (unencrypted)');
    results.recommendations.push('Some providers require specific security settings');
  }

  return results;
};

// Send domain expiry notification
const sendDomainExpiryNotification = async (domain, daysUntilExpiry) => {
  try {
    const smtpSettings = await getSmtpSettings();
    
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_server,
      port: smtpSettings.smtp_port,
      secure: smtpSettings.smtp_port === 465,
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    });

    const subject = daysUntilExpiry === 0 
      ? `URGENT: Domain ${domain.domain_name} has EXPIRED!`
      : `Domain ${domain.domain_name} expires in ${daysUntilExpiry} days`;

    const urgencyColor = daysUntilExpiry === 0 ? '#ff0000' : '#ff6600';
    const urgencyText = daysUntilExpiry === 0 ? 'EXPIRED' : 'EXPIRING SOON';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: ${urgencyColor}; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">${urgencyText}</h1>
        </div>
        
        <div style="padding: 20px; border: 1px solid #ddd;">
          <h2>Domain Expiry Notification</h2>
          
          <div style="background-color: #f9f9f9; padding: 15px; margin: 15px 0; border-radius: 5px;">
            <h3>Domain Details:</h3>
            <p><strong>Domain Name:</strong> ${domain.domain_name}</p>
            <p><strong>Expiry Date:</strong> ${new Date(domain.expiry_date).toLocaleDateString()}</p>
            <p><strong>Days Until Expiry:</strong> ${daysUntilExpiry === 0 ? 'EXPIRED TODAY' : daysUntilExpiry}</p>
            <p><strong>Registrar:</strong> ${domain.registrar_name || 'Not specified'}</p>
            <p><strong>Auto Renew:</strong> ${domain.auto_renew ? 'Yes' : 'No'}</p>
          </div>
          
          ${daysUntilExpiry === 0 ? `
            <div style="background-color: #ffe6e6; border: 2px solid #ff0000; padding: 15px; margin: 15px 0; border-radius: 5px;">
              <h3 style="color: #ff0000; margin-top: 0;">⚠️ URGENT ACTION REQUIRED</h3>
              <p>This domain has EXPIRED and may be at risk of being lost. Please take immediate action to renew it.</p>
            </div>
          ` : `
            <div style="background-color: #fff3cd; border: 2px solid #ff6600; padding: 15px; margin: 15px 0; border-radius: 5px;">
              <h3 style="color: #ff6600; margin-top: 0;">⚠️ ACTION REQUIRED</h3>
              <p>This domain will expire soon. Please ensure it is renewed before the expiry date.</p>
            </div>
          `}
          
          <div style="margin-top: 20px;">
            <p><strong>Next Steps:</strong></p>
            <ul>
              <li>Log into your domain registrar account</li>
              <li>Locate the domain ${domain.domain_name}</li>
              <li>Process the renewal payment</li>
              <li>Verify the new expiry date</li>
            </ul>
          </div>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            This is an automated notification from the Domain Management Portal.<br>
            Sent on: ${new Date().toLocaleString()}
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: smtpSettings.from_email,
      to: smtpSettings.to_email,
      subject: subject,
      html: html
    });

    console.log('Domain expiry notification sent:', info.messageId);
    return { success: true, messageId: info.messageId };

  } catch (error) {
    console.error('Error sending domain expiry notification:', error);
    throw new Error(`Failed to send domain expiry notification: ${error.message}`);
  }
};

// Send bulk domain notifications
const sendBulkDomainNotifications = async (domains, notificationType) => {
  try {
    const smtpSettings = await getSmtpSettings();
    
    const transporter = nodemailer.createTransport({
      host: smtpSettings.smtp_server,
      port: smtpSettings.smtp_port,
      secure: smtpSettings.smtp_port === 465,
      auth: {
        user: smtpSettings.smtp_username,
        pass: smtpSettings.smtp_password,
      },
    });

    const subject = `Bulk Domain ${notificationType} Notification - ${domains.length} domains`;

    let domainList = '';
    domains.forEach((domain, index) => {
      const daysUntilExpiry = Math.ceil((new Date(domain.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
      domainList += `
        <tr style="background-color: ${index % 2 === 0 ? '#f9f9f9' : '#ffffff'};">
          <td style="padding: 10px; border: 1px solid #ddd;">${domain.domain_name}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(domain.expiry_date).toLocaleDateString()}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${daysUntilExpiry}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${domain.auto_renew ? 'Yes' : 'No'}</td>
        </tr>
      `;
    });

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
        <div style="background-color: #007bff; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Bulk Domain ${notificationType}</h1>
        </div>
        
        <div style="padding: 20px; border: 1px solid #ddd;">
          <h2>Domain ${notificationType} Summary</h2>
          <p>This notification covers <strong>${domains.length} domains</strong> that require attention.</p>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background-color: #007bff; color: white;">
                <th style="padding: 10px; border: 1px solid #ddd;">Domain Name</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Expiry Date</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Days Until Expiry</th>
                <th style="padding: 10px; border: 1px solid #ddd;">Auto Renew</th>
              </tr>
            </thead>
            <tbody>
              ${domainList}
            </tbody>
          </table>
          
          <div style="background-color: #e7f3ff; border: 1px solid #007bff; padding: 15px; margin: 15px 0; border-radius: 5px;">
            <h3 style="color: #007bff; margin-top: 0;">Recommended Actions:</h3>
            <ul>
              <li>Review all listed domains</li>
              <li>Prioritize domains with fewer days until expiry</li>
              <li>Process renewals for critical domains first</li>
              <li>Update auto-renewal settings where appropriate</li>
            </ul>
          </div>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            This is an automated bulk notification from the Domain Management Portal.<br>
            Sent on: ${new Date().toLocaleString()}
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: smtpSettings.from_email,
      to: smtpSettings.to_email,
      subject: subject,
      html: html
    });

    console.log('Bulk domain notification sent:', info.messageId);
    return { success: true, messageId: info.messageId };

  } catch (error) {
    console.error('Error sending bulk domain notification:', error);
    throw new Error(`Failed to send bulk domain notification: ${error.message}`);
  }
};

// Get domains expiring within the next 30 days
const getExpiringDomains = async (pool) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*, r.name as registrar_name
      FROM domains d
      LEFT JOIN registrars r ON d.registrar_id = r.id
      WHERE d.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
        AND d.status = 'active'
    `);
    return rows;
  } catch (error) {
    console.error('Error getting expiring domains:', error);
    return [];
  }
};

// Get domains that have already expired
const getExpiredDomains = async (pool) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*, r.name as registrar_name
      FROM domains d
      LEFT JOIN registrars r ON d.registrar_id = r.id
      WHERE d.expiry_date < CURDATE()
        AND d.status = 'active'
    `);
    return rows;
  } catch (error) {
    console.error('Error getting expired domains:', error);
    return [];
  }
};

module.exports = {
  getSmtpSettings,
  testSmtpConnection,
  troubleshootSmtpConnection,
  sendDomainExpiryNotification,
  sendBulkDomainNotifications,
  getExpiringDomains,
  getExpiredDomains
}; 