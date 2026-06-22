const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { 
  getSmtpSettings, 
  saveSmtpSettings, 
  testSmtpConnection,
  troubleshootSmtpConnection
} = require('../controllers/smtpController');

// Get SMTP settings (admin only)
router.get('/', authenticateToken, isAdmin, getSmtpSettings);

// Save SMTP settings (admin only)
router.post('/', authenticateToken, isAdmin, saveSmtpSettings);

// Test SMTP connection (admin only)
router.post('/test', authenticateToken, isAdmin, testSmtpConnection);

// Troubleshoot SMTP connection (admin only)
router.post('/troubleshoot', authenticateToken, isAdmin, troubleshootSmtpConnection);

module.exports = router; 