const { pool } = require('../config/database');
const { encrypt, decrypt, logSecurityEvent, getClientIp } = require('../utils/securityUtils');

// Get SMTP settings
const getSmtpSettings = async (req, res) => {
  try {
    const [settings] = await pool.query(
      'SELECT id, smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email, is_active FROM smtp_settings WHERE is_active = TRUE ORDER BY id DESC LIMIT 1'
    );
    
    if (settings.length === 0) {
      return res.status(404).json({ message: 'No SMTP settings found' });
    }
    
    const setting = settings[0];
    
    // Decrypt sensitive data
    const decryptedUsername = setting.smtp_username ? decrypt(setting.smtp_username) : '';
    const decryptedPassword = setting.smtp_password ? decrypt(setting.smtp_password) : '';
    
    res.json({
      id: setting.id,
      smtp_server: setting.smtp_server,
      smtp_port: setting.smtp_port,
      smtp_username: decryptedUsername,
      smtp_password: decryptedPassword,
      from_email: setting.from_email,
      to_email: setting.to_email,
      is_active: setting.is_active
    });
  } catch (error) {
    console.error('Error getting SMTP settings:', error);
    res.status(500).json({ message: 'Failed to get SMTP settings' });
  }
};

// Save SMTP settings
const saveSmtpSettings = async (req, res) => {
  try {
    const { smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email } = req.body;
    
    // Validate required fields
    if (!smtp_server || !smtp_port || !smtp_username || !smtp_password || !from_email || !to_email) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    // Validate port number
    if (isNaN(smtp_port) || smtp_port < 1 || smtp_port > 65535) {
      return res.status(400).json({ message: 'Invalid port number' });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(from_email) || !emailRegex.test(to_email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    
    // Encrypt sensitive data
    const encryptedPassword = encrypt(smtp_password);
    const encryptedUsername = encrypt(smtp_username);
    
    // Deactivate all existing settings
    await pool.query('UPDATE smtp_settings SET is_active = FALSE');
    
    // Insert new settings
    const [result] = await pool.query(
      'INSERT INTO smtp_settings (smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email) VALUES (?, ?, ?, ?, ?, ?)',
      [smtp_server, smtp_port, encryptedUsername, encryptedPassword, from_email, to_email]
    );
    
    // Log SMTP settings update
    await logSecurityEvent(
      'smtp_settings_updated',
      { setting_id: result.insertId, smtp_server, smtp_port, from_email },
      req.user.id,
      getClientIp(req),
      req.headers['user-agent']
    );
    
    res.json({ 
      message: 'SMTP settings saved successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error saving SMTP settings:', error);
    res.status(500).json({ message: 'Failed to save SMTP settings' });
  }
};

// Test SMTP connection
const testSmtpConnection = async (req, res) => {
  try {
    const { smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email } = req.body;
    
    // Validate required fields
    if (!smtp_server || !smtp_port || !smtp_username || !smtp_password || !from_email || !to_email) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    // Test SMTP connection using the email utility
    const { testSmtpConnection } = require('../utils/emailUtils');
    
    const testResult = await testSmtpConnection({
      smtp_server,
      smtp_port,
      smtp_username,
      smtp_password,
      from_email,
      to_email
    });
    
    // Log SMTP test
    await logSecurityEvent(
      'smtp_test',
      { 
        smtp_server, 
        smtp_port, 
        success: testResult.success,
        error: testResult.error 
      },
      req.user.id,
      getClientIp(req),
      req.headers['user-agent'],
      testResult.success
    );
    
    if (testResult.success) {
      res.json({ message: 'SMTP connection test successful' });
    } else {
      res.status(400).json({ message: 'SMTP connection test failed', error: testResult.error });
    }
  } catch (error) {
    console.error('Error testing SMTP connection:', error);
    
    // Log SMTP test error
    await logSecurityEvent(
      'smtp_test_error',
      { error: error.message },
      req.user.id,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    
    res.status(500).json({ message: 'SMTP connection test failed', error: error.message });
  }
};

// Troubleshoot SMTP connection
const troubleshootSmtpConnection = async (req, res) => {
  try {
    const { troubleshootSmtpConnection } = require('../utils/emailUtils');
    
    // Get current SMTP settings
    const [settings] = await pool.query(
      'SELECT smtp_server, smtp_port, smtp_username, smtp_password, from_email, to_email FROM smtp_settings WHERE is_active = TRUE ORDER BY id DESC LIMIT 1'
    );
    
    if (settings.length === 0) {
      return res.status(404).json({ 
        message: 'No SMTP settings found',
        recommendations: [
          'Configure SMTP settings in the admin panel',
          'Enter your email provider\'s SMTP details',
          'Common providers: Gmail, Outlook, Yahoo, etc.'
        ]
      });
    }
    
    const setting = settings[0];
    
    // Decrypt sensitive data
    const { decrypt } = require('../utils/securityUtils');
    const decryptedUsername = setting.smtp_username ? decrypt(setting.smtp_username) : '';
    const decryptedPassword = setting.smtp_password ? decrypt(setting.smtp_password) : '';
    
    const smtpConfig = {
      smtp_server: setting.smtp_server,
      smtp_port: setting.smtp_port,
      smtp_username: decryptedUsername,
      smtp_password: decryptedPassword,
      from_email: setting.from_email,
      to_email: setting.to_email
    };
    
    // Run comprehensive troubleshooting
    const results = await troubleshootSmtpConnection(smtpConfig);
    
    // Log troubleshooting attempt
    await logSecurityEvent(
      'smtp_troubleshoot',
      { 
        smtp_server: setting.smtp_server, 
        smtp_port: setting.smtp_port,
        connectionTest: results.connectionTest,
        authenticationTest: results.authenticationTest,
        sendTest: results.sendTest,
        errorCount: results.errors.length
      },
      req.user.id,
      getClientIp(req),
      req.headers['user-agent'],
      results.connectionTest && results.authenticationTest && results.sendTest
    );
    
    res.json({
      message: 'SMTP troubleshooting completed',
      results: {
        connectionTest: results.connectionTest,
        authenticationTest: results.authenticationTest,
        sendTest: results.sendTest,
        errors: results.errors,
        recommendations: results.recommendations,
        messageId: results.messageId
      }
    });
    
  } catch (error) {
    console.error('Error troubleshooting SMTP connection:', error);
    
    // Log troubleshooting error
    await logSecurityEvent(
      'smtp_troubleshoot_error',
      { error: error.message },
      req.user.id,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    
    res.status(500).json({ 
      message: 'SMTP troubleshooting failed', 
      error: error.message,
      recommendations: [
        'Check if SMTP settings are properly configured',
        'Verify email credentials are correct',
        'Ensure email provider allows SMTP access',
        'Check firewall and network settings'
      ]
    });
  }
};

module.exports = {
  getSmtpSettings,
  saveSmtpSettings,
  testSmtpConnection,
  troubleshootSmtpConnection
}; 