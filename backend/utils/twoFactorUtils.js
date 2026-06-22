const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { pool } = require('../config/database');
const { encrypt, decrypt, generateSecureToken, logSecurityEvent } = require('./securityUtils');

// Generate 2FA secret for a user
const generateTwoFactorSecret = (userEmail) => {
  const secret = speakeasy.generateSecret({
    name: `Domain Management System (${userEmail})`,
    issuer: 'DMS',
    length: 32
  });
  
  return secret;
};

// Generate QR code URL for 2FA setup
const generateQRCode = async (secret) => {
  try {
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
    return qrCodeUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
};

// Verify 2FA token
const verifyTwoFactorToken = (secret, token) => {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: token,
    window: 2 // Allow 2 time steps before and after
  });
};

// Generate backup codes
const generateBackupCodes = (count = 10) => {
  const codes = [];
  for (let i = 0; i < count; i++) {
    codes.push(generateSecureToken(8).toUpperCase());
  }
  return codes;
};

// Verify backup code
const verifyBackupCode = async (userId, code) => {
  try {
    const [rows] = await pool.query(
      'SELECT backup_codes FROM two_factor_auth WHERE user_id = ? AND is_enabled = TRUE',
      [userId]
    );
    
    if (rows.length === 0) {
      return false;
    }
    
    const backupCodes = JSON.parse(rows[0].backup_codes || '[]');
    const codeIndex = backupCodes.indexOf(code);
    
    if (codeIndex === -1) {
      return false;
    }
    
    // Remove used backup code
    backupCodes.splice(codeIndex, 1);
    await pool.query(
      'UPDATE two_factor_auth SET backup_codes = ? WHERE user_id = ?',
      [JSON.stringify(backupCodes), userId]
    );
    
    return true;
  } catch (error) {
    console.error('Error verifying backup code:', error);
    return false;
  }
};

// Enable 2FA for a user
const enableTwoFactor = async (userId, secret, backupCodes) => {
  try {
    const encryptedSecret = encrypt(secret.base32);
    
    await pool.query(
      'INSERT INTO two_factor_auth (user_id, secret, is_enabled, backup_codes) VALUES (?, ?, TRUE, ?) ON DUPLICATE KEY UPDATE secret = ?, is_enabled = TRUE, backup_codes = ?',
      [userId, encryptedSecret, JSON.stringify(backupCodes), encryptedSecret, JSON.stringify(backupCodes)]
    );
    
    return true;
  } catch (error) {
    console.error('Error enabling 2FA:', error);
    return false;
  }
};

// Disable 2FA for a user
const disableTwoFactor = async (userId) => {
  try {
    await pool.query(
      'UPDATE two_factor_auth SET is_enabled = FALSE, secret = NULL, backup_codes = NULL WHERE user_id = ?',
      [userId]
    );
    
    return true;
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    return false;
  }
};

// Check if 2FA is enabled for a user
const isTwoFactorEnabled = async (userId) => {
  try {
    const [rows] = await pool.query(
      'SELECT is_enabled FROM two_factor_auth WHERE user_id = ?',
      [userId]
    );
    
    return rows.length > 0 && rows[0].is_enabled;
  } catch (error) {
    console.error('Error checking 2FA status:', error);
    return false;
  }
};

// Get 2FA secret for verification
const getTwoFactorSecret = async (userId) => {
  try {
    const [rows] = await pool.query(
      'SELECT secret FROM two_factor_auth WHERE user_id = ? AND is_enabled = TRUE',
      [userId]
    );
    
    if (rows.length === 0) {
      return null;
    }
    
    return decrypt(rows[0].secret);
  } catch (error) {
    console.error('Error getting 2FA secret:', error);
    return null;
  }
};

// Get remaining backup codes
const getBackupCodes = async (userId) => {
  try {
    const [rows] = await pool.query(
      'SELECT backup_codes FROM two_factor_auth WHERE user_id = ? AND is_enabled = TRUE',
      [userId]
    );
    
    if (rows.length === 0) {
      return [];
    }
    
    return JSON.parse(rows[0].backup_codes || '[]');
  } catch (error) {
    console.error('Error getting backup codes:', error);
    return [];
  }
};

// Regenerate backup codes
const regenerateBackupCodes = async (userId) => {
  try {
    const newBackupCodes = generateBackupCodes();
    
    await pool.query(
      'UPDATE two_factor_auth SET backup_codes = ? WHERE user_id = ? AND is_enabled = TRUE',
      [JSON.stringify(newBackupCodes), userId]
    );
    
    return newBackupCodes;
  } catch (error) {
    console.error('Error regenerating backup codes:', error);
    return null;
  }
};

module.exports = {
  generateTwoFactorSecret,
  generateQRCode,
  verifyTwoFactorToken,
  generateBackupCodes,
  verifyBackupCode,
  enableTwoFactor,
  disableTwoFactor,
  isTwoFactorEnabled,
  getTwoFactorSecret,
  getBackupCodes,
  regenerateBackupCodes
}; 