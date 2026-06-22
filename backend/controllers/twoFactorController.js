const { pool } = require('../config/database');
const { 
  logSecurityEvent, 
  getClientIp 
} = require('../utils/securityUtils');
const {
  generateTwoFactorSecret,
  generateQRCode,
  verifyTwoFactorToken,
  generateBackupCodes,
  enableTwoFactor,
  disableTwoFactor,
  isTwoFactorEnabled,
  getTwoFactorSecret,
  getBackupCodes,
  regenerateBackupCodes
} = require('../utils/twoFactorUtils');

// Setup 2FA for a user
const setupTwoFactor = async (req, res) => {
  try {
    // Check if this is a provisional setup (first time) or authenticated user
    let userId;
    let isProvisional = false;
    
    if (req.user && req.user.provisional) {
      // Provisional token from first-time login
      userId = req.user.id;
      isProvisional = true;
    } else if (req.user) {
      // Regular authenticated user
      userId = req.user.id;
    } else {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Check if 2FA is already enabled
    const alreadyEnabled = await isTwoFactorEnabled(userId);
    if (alreadyEnabled) {
      return res.status(400).json({ message: '2FA is already enabled' });
    }

    // Get user email for QR code
    const [users] = await pool.query(
      'SELECT email FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userEmail = users[0].email;

    // Generate 2FA secret
    const secret = generateTwoFactorSecret(userEmail);
    
    // Generate QR code
    const qrCodeUrl = await generateQRCode(secret);
    
    // Generate backup codes
    const backupCodes = generateBackupCodes(10);

    // Store temporary secret (not enabled yet)
    const encryptedSecret = require('../utils/securityUtils').encrypt(secret.base32);
    
    await pool.query(
      'INSERT INTO two_factor_auth (user_id, secret, is_enabled, backup_codes) VALUES (?, ?, FALSE, ?) ON DUPLICATE KEY UPDATE secret = ?, backup_codes = ?',
      [userId, encryptedSecret, JSON.stringify(backupCodes), encryptedSecret, JSON.stringify(backupCodes)]
    );

    // Log 2FA setup initiated
    await logSecurityEvent(
      '2fa_setup_initiated',
      { user_id: userId, provisional: isProvisional },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: '2FA setup initiated',
      secret: secret.base32, // For manual entry
      qrCodeUrl,
      backupCodes,
      setupComplete: false,
      isProvisional
    });

  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ message: 'Failed to setup 2FA' });
  }
};

// Verify and enable 2FA
const verifyAndEnableTwoFactor = async (req, res) => {
  try {
    const { token } = req.body;
    let userId;
    let isProvisional = false;
    
    if (req.user && req.user.provisional) {
      // Provisional token from first-time login
      userId = req.user.id;
      isProvisional = true;
    } else if (req.user) {
      // Regular authenticated user
      userId = req.user.id;
    } else {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!token) {
      return res.status(400).json({ message: '2FA token is required' });
    }

    // Get the temporary secret
    const [rows] = await pool.query(
      'SELECT secret FROM two_factor_auth WHERE user_id = ? AND is_enabled = FALSE',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: '2FA setup not initiated or already enabled' });
    }

    const secret = require('../utils/securityUtils').decrypt(rows[0].secret);

    // Verify the token
    const isValid = verifyTwoFactorToken(secret, token);
    if (!isValid) {
      await logSecurityEvent(
        '2fa_verification_failed',
        { user_id: userId },
        userId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(400).json({ message: 'Invalid 2FA token' });
    }

    // Enable 2FA
    await pool.query(
      'UPDATE two_factor_auth SET is_enabled = TRUE WHERE user_id = ?',
      [userId]
    );
    // Also update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = TRUE WHERE id = ?',
      [userId]
    );

    // Log 2FA enabled
    await logSecurityEvent(
      '2fa_enabled',
      { user_id: userId, provisional: isProvisional },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    // If this was a provisional setup, generate a proper session token
    let sessionData = {
      message: '2FA enabled successfully',
      setupComplete: true
    };

    if (isProvisional) {
      // Get user info for proper token
      const [users] = await pool.query(
        'SELECT id, name, email, role FROM users WHERE id = ?',
        [userId]
      );

      if (users.length > 0) {
        const user = users[0];
        
        // Generate proper session tokens
        const accessToken = require('../utils/securityUtils').generateJwtToken({
          id: user.id,
          email: user.email,
          role: user.role
        }, '15m');

        const refreshToken = require('../utils/securityUtils').generateRefreshToken();
        const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        // Store refresh token
        await pool.query(
          'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
          [user.id, refreshToken, refreshTokenExpiry]
        );

        sessionData = {
          ...sessionData,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
          },
          token: accessToken,
          refreshToken,
          expiresIn: 15 * 60 // 15 minutes in seconds
        };
      }
    }

    res.json(sessionData);

  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({ message: 'Failed to verify 2FA' });
  }
};

// Disable 2FA
const disableTwoFactorAuth = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.id;

    if (!password) {
      return res.status(400).json({ message: 'Password is required to disable 2FA' });
    }

    // Verify password
    const [users] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const bcrypt = require('bcryptjs');
    const isValidPassword = await bcrypt.compare(password, users[0].password);
    
    if (!isValidPassword) {
      await logSecurityEvent(
        '2fa_disable_failed',
        { reason: 'invalid_password', user_id: userId },
        userId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid password' });
    }

    // Disable 2FA
    await disableTwoFactor(userId);
    // Also update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = FALSE WHERE id = ?',
      [userId]
    );

    // Log 2FA disabled
    await logSecurityEvent(
      '2fa_disabled',
      { user_id: userId },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: '2FA disabled successfully' });

  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ message: 'Failed to disable 2FA' });
  }
};

// Get 2FA status
const getTwoFactorStatus = async (req, res) => {
  try {
    const userId = req.user.id;

    const enabled = await isTwoFactorEnabled(userId);
    const backupCodes = enabled ? await getBackupCodes(userId) : [];

    res.json({
      enabled,
      backupCodesRemaining: backupCodes.length
    });

  } catch (error) {
    console.error('Get 2FA status error:', error);
    res.status(500).json({ message: 'Failed to get 2FA status' });
  }
};

// Regenerate backup codes
const regenerateBackupCodesAction = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.id;

    if (!password) {
      return res.status(400).json({ message: 'Password is required to regenerate backup codes' });
    }

    // Verify password
    const [users] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const bcrypt = require('bcryptjs');
    const isValidPassword = await bcrypt.compare(password, users[0].password);
    
    if (!isValidPassword) {
      await logSecurityEvent(
        'backup_codes_regeneration_failed',
        { reason: 'invalid_password', user_id: userId },
        userId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid password' });
    }

    // Check if 2FA is enabled
    const enabled = await isTwoFactorEnabled(userId);
    if (!enabled) {
      return res.status(400).json({ message: '2FA must be enabled to regenerate backup codes' });
    }

    // Regenerate backup codes
    const newBackupCodes = await regenerateBackupCodes(userId);

    if (!newBackupCodes) {
      return res.status(500).json({ message: 'Failed to regenerate backup codes' });
    }

    // Log backup codes regenerated
    await logSecurityEvent(
      'backup_codes_regenerated',
      { user_id: userId },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: 'Backup codes regenerated successfully',
      backupCodes: newBackupCodes
    });

  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    res.status(500).json({ message: 'Failed to regenerate backup codes' });
  }
};

// Get backup codes (for display)
const getBackupCodesAction = async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if 2FA is enabled
    const enabled = await isTwoFactorEnabled(userId);
    if (!enabled) {
      return res.status(400).json({ message: '2FA must be enabled to view backup codes' });
    }

    const backupCodes = await getBackupCodes(userId);

    res.json({
      backupCodes,
      remaining: backupCodes.length
    });

  } catch (error) {
    console.error('Get backup codes error:', error);
    res.status(500).json({ message: 'Failed to get backup codes' });
  }
};

// Admin functions for managing other users' 2FA

// Setup 2FA for a specific user (admin only)
const setupTwoFactorForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const adminId = req.user.id;

    // Check if target user exists
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const targetUser = users[0];

    // Check if 2FA is already enabled for target user
    const alreadyEnabled = await isTwoFactorEnabled(userId);
    if (alreadyEnabled) {
      return res.status(400).json({ message: '2FA is already enabled for this user' });
    }

    // Generate 2FA secret
    const secret = generateTwoFactorSecret(targetUser.email);
    
    // Generate QR code
    const qrCodeUrl = await generateQRCode(secret);
    
    // Generate backup codes
    const backupCodes = generateBackupCodes(10);

    // Store temporary secret (not enabled yet)
    const encryptedSecret = require('../utils/securityUtils').encrypt(secret.base32);
    
    await pool.query(
      'INSERT INTO two_factor_auth (user_id, secret, is_enabled, backup_codes) VALUES (?, ?, FALSE, ?) ON DUPLICATE KEY UPDATE secret = ?, backup_codes = ?',
      [userId, encryptedSecret, JSON.stringify(backupCodes), encryptedSecret, JSON.stringify(backupCodes)]
    );

    // Log admin 2FA setup for user
    await logSecurityEvent(
      'admin_2fa_setup_initiated',
      { target_user_id: userId, admin_id: adminId },
      adminId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: '2FA setup initiated for user',
      secret: secret.base32, // For manual entry
      qrCode: qrCodeUrl,
      backupCodes,
      setupComplete: false,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email
      }
    });

  } catch (error) {
    console.error('Admin 2FA setup error:', error);
    res.status(500).json({ message: 'Failed to setup 2FA for user' });
  }
};

// Verify and enable 2FA for a specific user (admin only)
const verifyAndEnableTwoFactorForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { code } = req.body;
    const adminId = req.user.id;

    if (!code) {
      return res.status(400).json({ message: '2FA code is required' });
    }

    // Check if target user exists
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const targetUser = users[0];

    // Get the temporary secret
    const [rows] = await pool.query(
      'SELECT secret FROM two_factor_auth WHERE user_id = ? AND is_enabled = FALSE',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: '2FA setup not initiated or already enabled for this user' });
    }

    const secret = require('../utils/securityUtils').decrypt(rows[0].secret);

    // Verify the token
    const isValid = verifyTwoFactorToken(secret, code);
    if (!isValid) {
      await logSecurityEvent(
        'admin_2fa_verification_failed',
        { target_user_id: userId, admin_id: adminId },
        adminId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(400).json({ message: 'Invalid 2FA code' });
    }

    // Enable 2FA for the user
    await pool.query(
      'UPDATE two_factor_auth SET is_enabled = TRUE WHERE user_id = ?',
      [userId]
    );
    // Also update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = TRUE WHERE id = ?',
      [userId]
    );

    // Log admin 2FA enabled for user
    await logSecurityEvent(
      'admin_2fa_enabled',
      { target_user_id: userId, admin_id: adminId },
      adminId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: '2FA enabled successfully for user',
      setupComplete: true,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email
      }
    });

  } catch (error) {
    console.error('Admin 2FA verification error:', error);
    res.status(500).json({ message: 'Failed to verify 2FA for user' });
  }
};

// Disable 2FA for a specific user (admin only)
const disableTwoFactorForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { password } = req.body;
    const adminId = req.user.id;

    if (!password) {
      return res.status(400).json({ message: 'Admin password is required to disable 2FA' });
    }

    // Verify admin password
    const [adminUsers] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [adminId]
    );

    if (adminUsers.length === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    const bcrypt = require('bcryptjs');
    const isValidPassword = await bcrypt.compare(password, adminUsers[0].password);
    
    if (!isValidPassword) {
      await logSecurityEvent(
        'admin_2fa_disable_failed',
        { reason: 'invalid_admin_password', target_user_id: userId, admin_id: adminId },
        adminId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid admin password' });
    }

    // Check if target user exists
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    const targetUser = users[0];

    // Check if 2FA is enabled for target user
    const enabled = await isTwoFactorEnabled(userId);
    if (!enabled) {
      return res.status(400).json({ message: '2FA is not enabled for this user' });
    }

    // Disable 2FA for the user
    await disableTwoFactor(userId);
    // Also update users table
    await pool.query(
      'UPDATE users SET two_factor_enabled = FALSE WHERE id = ?',
      [userId]
    );

    // Log admin 2FA disabled for user
    await logSecurityEvent(
      'admin_2fa_disabled',
      { target_user_id: userId, admin_id: adminId },
      adminId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: '2FA disabled successfully for user',
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email
      }
    });

  } catch (error) {
    console.error('Admin 2FA disable error:', error);
    res.status(500).json({ message: 'Failed to disable 2FA for user' });
  }
};

// Get 2FA status for a specific user (admin only)
const getTwoFactorStatusForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const adminId = req.user.id;

    // Check if target user exists
    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const targetUser = users[0];
    const enabled = await isTwoFactorEnabled(userId);
    const backupCodes = enabled ? await getBackupCodes(userId) : [];

    // Log admin 2FA status check
    await logSecurityEvent(
      'admin_2fa_status_check',
      { target_user_id: userId, admin_id: adminId },
      adminId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      enabled,
      backupCodesRemaining: backupCodes.length,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email
      }
    });

  } catch (error) {
    console.error('Admin get 2FA status error:', error);
    res.status(500).json({ message: 'Failed to get 2FA status for user' });
  }
};

module.exports = {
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
}; 