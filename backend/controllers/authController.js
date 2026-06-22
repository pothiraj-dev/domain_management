const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { 
  generateJwtToken, 
  generateRefreshToken, 
  logSecurityEvent, 
  getClientIp,
  validatePasswordStrength,
  sanitizeInput 
} = require('../utils/securityUtils');
const { 
  isTwoFactorEnabled, 
  verifyTwoFactorToken, 
  verifyBackupCode,
  getTwoFactorSecret
} = require('../utils/twoFactorUtils');

// Login with mandatory 2FA
const login = async (req, res) => {
  try {
    const { email, password, twoFactorCode, backupCode } = req.body;
    
    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email);
    const sanitizedPassword = sanitizeInput(password);
    
    if (!sanitizedEmail || !sanitizedPassword) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Get user from database
    const [users] = await pool.query(
      'SELECT id, name, email, password, role, status FROM users WHERE email = ?',
      [sanitizedEmail]
    );

    if (users.length === 0) {
      await logSecurityEvent(
        'login_failed',
        { reason: 'user_not_found', email: sanitizedEmail },
        null,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    // Check if user is active
    if (user.status !== 'active') {
      await logSecurityEvent(
        'login_failed',
        { reason: 'account_inactive', user_id: user.id },
        user.id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Account is inactive' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(sanitizedPassword, user.password);
    if (!isValidPassword) {
      await logSecurityEvent(
        'login_failed',
        { reason: 'invalid_password', user_id: user.id },
        user.id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if 2FA is enabled
    const twoFactorEnabled = await isTwoFactorEnabled(user.id);
    
    if (!twoFactorEnabled) {
      // 2FA is mandatory - user must set it up first
      // Generate a provisional token for 2FA setup (short duration)
      const provisionalToken = generateJwtToken({
        id: user.id,
        email: user.email,
        role: user.role,
        provisional: true // Flag to indicate this is a provisional token
      }, '10m'); // 10 minutes for setup

      await logSecurityEvent(
        'login_provisional_2fa_setup',
        { user_id: user.id },
        user.id,
        getClientIp(req),
        req.headers['user-agent']
      );
      
      return res.status(200).json({ 
        message: '2FA setup required',
        requiresTwoFactorSetup: true,
        userId: user.id,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        provisionalToken, // Temporary token for 2FA setup
        expiresIn: 10 * 60 // 10 minutes in seconds
      });
    }

    // 2FA is enabled - require 2FA code
    if (!twoFactorCode && !backupCode) {
      // First step of 2FA login - return success but require 2FA code
      await logSecurityEvent(
        'login_2fa_required',
        { user_id: user.id },
        user.id,
        getClientIp(req),
        req.headers['user-agent']
      );
      
      return res.status(200).json({ 
        message: '2FA code required',
        requiresTwoFactor: true,
        userId: user.id
      });
    }

    // Verify 2FA code
    let twoFactorValid = false;
    
    if (twoFactorCode) {
      const secret = await getTwoFactorSecret(user.id);
      if (secret) {
        twoFactorValid = verifyTwoFactorToken(secret, twoFactorCode);
      }
    } else if (backupCode) {
      twoFactorValid = await verifyBackupCode(user.id, backupCode);
    }

    if (!twoFactorValid) {
      await logSecurityEvent(
        'login_failed',
        { reason: 'invalid_2fa', user_id: user.id },
        user.id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid 2FA code' });
    }

    // Generate tokens
    const accessToken = generateJwtToken({
      id: user.id,
      email: user.email,
      role: user.role
    }, '15m');

    const refreshToken = generateRefreshToken();
    const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Store refresh token
    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user.id, refreshToken, refreshTokenExpiry]
    );

    // Log successful login
    await logSecurityEvent(
      'login_success',
      { method: 'password_2fa' },
      user.id,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: accessToken,
      refreshToken,
      expiresIn: 15 * 60 // 15 minutes in seconds
    });

  } catch (error) {
    console.error('Login error:', error);
    await logSecurityEvent(
      'login_error',
      { error: error.message },
      null,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    res.status(500).json({ message: 'Login failed' });
  }
};

// Refresh access token
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token required' });
    }

    // Verify refresh token
    const [tokens] = await pool.query(
      'SELECT user_id, expires_at, is_revoked FROM refresh_tokens WHERE token = ?',
      [refreshToken]
    );

    if (tokens.length === 0) {
      await logSecurityEvent(
        'refresh_token_invalid',
        { token_hash: refreshToken.substring(0, 8) + '...' },
        null,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const tokenData = tokens[0];

    if (tokenData.is_revoked) {
      await logSecurityEvent(
        'refresh_token_revoked',
        { user_id: tokenData.user_id },
        tokenData.user_id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Refresh token revoked' });
    }

    if (new Date() > new Date(tokenData.expires_at)) {
      await logSecurityEvent(
        'refresh_token_expired',
        { user_id: tokenData.user_id },
        tokenData.user_id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Refresh token expired' });
    }

    // Get user data
    const [users] = await pool.query(
      'SELECT id, email, role FROM users WHERE id = ?',
      [tokenData.user_id]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'User not found' });
    }

    const user = users[0];

    // Generate new access token
    const newAccessToken = generateJwtToken({
      id: user.id,
      email: user.email,
      role: user.role
    }, '15m');

    // Log token refresh
    await logSecurityEvent(
      'token_refreshed',
      { user_id: user.id },
      user.id,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      accessToken: newAccessToken,
      expiresIn: 15 * 60
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ message: 'Token refresh failed' });
  }
};

// Logout (revoke refresh token)
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      // Revoke the refresh token
      await pool.query(
        'UPDATE refresh_tokens SET is_revoked = TRUE WHERE token = ?',
        [refreshToken]
      );
    }

    // Log logout
    await logSecurityEvent(
      'logout',
      { method: 'manual' },
      req.user?.id,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: 'Logout successful' });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};

// Logout from all devices
const logoutAll = async (req, res) => {
  try {
    const userId = req.user.id;

    // Revoke all refresh tokens for the user
    await pool.query(
      'UPDATE refresh_tokens SET is_revoked = TRUE WHERE user_id = ?',
      [userId]
    );

    // Log logout all
    await logSecurityEvent(
      'logout_all',
      { user_id: userId },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: 'Logged out from all devices' });

  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required' });
    }

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({ 
        message: 'Password does not meet requirements',
        errors: passwordValidation.errors
      });
    }

    // Get current user
    const [users] = await pool.query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
    if (!isValidPassword) {
      await logSecurityEvent(
        'password_change_failed',
        { reason: 'invalid_current_password' },
        userId,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, userId]
    );

    // Revoke all refresh tokens (force re-login)
    await pool.query(
      'UPDATE refresh_tokens SET is_revoked = TRUE WHERE user_id = ?',
      [userId]
    );

    // Log password change
    await logSecurityEvent(
      'password_changed',
      { user_id: userId },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: 'Password changed successfully' });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Password change failed' });
  }
};

// Get current user profile
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [users] = await pool.query(
      'SELECT id, name, email, role, status, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];

    // Check 2FA status
    const twoFactorEnabled = await isTwoFactorEnabled(userId);

    res.json({
      user: {
        ...user,
        twoFactorEnabled
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to get profile' });
  }
};

module.exports = {
  login,
  refreshToken,
  logout,
  logoutAll,
  changePassword,
  getProfile
}; 