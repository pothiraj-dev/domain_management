const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const {
  getSecurityLogs,
  getSecurityStats,
  getUserSecuritySummary,
  getSecurityAlerts,
  exportSecurityLogs
} = require('../controllers/securityController');

// Get security logs (admin only)
router.get('/logs', authenticateToken, isAdmin, getSecurityLogs);

// Get security statistics (admin only)
router.get('/stats', authenticateToken, isAdmin, getSecurityStats);

// Get security alerts (admin only)
router.get('/alerts', authenticateToken, isAdmin, getSecurityAlerts);

// Export security logs (admin only)
router.get('/export', authenticateToken, isAdmin, exportSecurityLogs);

// Get user security summary (admin or own user)
router.get('/user/:userId', authenticateToken, getUserSecuritySummary);

module.exports = router; 