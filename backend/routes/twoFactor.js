const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const {
  setupTwoFactor,
  verifyAndEnableTwoFactor,
  disableTwoFactorAuth,
  getTwoFactorStatus,
  regenerateBackupCodesAction,
  getBackupCodesAction,
  // Admin functions for managing other users' 2FA
  setupTwoFactorForUser,
  verifyAndEnableTwoFactorForUser,
  disableTwoFactorForUser,
  getTwoFactorStatusForUser
} = require('../controllers/twoFactorController');

// User's own 2FA management
// Setup 2FA
router.post('/setup', authenticateToken, setupTwoFactor);

// Verify and enable 2FA
router.post('/verify', authenticateToken, verifyAndEnableTwoFactor);

// Disable 2FA
router.post('/disable', authenticateToken, disableTwoFactorAuth);

// Get 2FA status
router.get('/status', authenticateToken, getTwoFactorStatus);

// Regenerate backup codes
router.post('/regenerate-backup-codes', authenticateToken, regenerateBackupCodesAction);

// Get backup codes
router.get('/backup-codes', authenticateToken, getBackupCodesAction);

// Admin routes for managing other users' 2FA
// Setup 2FA for specific user (admin only)
router.post('/setup/:userId', authenticateToken, isAdmin, setupTwoFactorForUser);

// Verify and enable 2FA for specific user (admin only)
router.post('/verify/:userId', authenticateToken, isAdmin, verifyAndEnableTwoFactorForUser);

// Disable 2FA for specific user (admin only)
router.post('/disable/:userId', authenticateToken, isAdmin, disableTwoFactorForUser);

// Get 2FA status for specific user (admin only)
router.get('/status/:userId', authenticateToken, isAdmin, getTwoFactorStatusForUser);

module.exports = router; 