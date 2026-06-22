const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { authenticateToken, rateLimitLogin } = require('../middleware/auth');
const { 
  login, 
  refreshToken, 
  logout, 
  logoutAll, 
  changePassword, 
  getProfile 
} = require('../controllers/authController');

// Login with rate limiting
router.post('/login', rateLimitLogin, login);

// Refresh token
router.post('/refresh', refreshToken);

// Logout
router.post('/logout', authenticateToken, logout);

// Logout from all devices
router.post('/logout-all', authenticateToken, logoutAll);

// Change password
router.post('/change-password', authenticateToken, changePassword);

// Get user profile
router.get('/profile', authenticateToken, getProfile);

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, role, organization_id, status FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Add a test route to check if the server is working
router.get('/test', (req, res) => {
  res.json({ message: 'Auth route is working' });
});

module.exports = router; 