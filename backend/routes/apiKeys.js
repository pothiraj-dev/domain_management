const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  getApiKeyDetails,
  updateApiKey,
  getApiKeyStats
} = require('../controllers/apiKeyController');

// Create new API key
router.post('/', authenticateToken, createApiKey);

// List API keys
router.get('/', authenticateToken, listApiKeys);

// Get API key statistics
router.get('/stats', authenticateToken, getApiKeyStats);

// Get API key details
router.get('/:keyId', authenticateToken, getApiKeyDetails);

// Update API key
router.put('/:keyId', authenticateToken, updateApiKey);

// Revoke API key
router.delete('/:keyId', authenticateToken, revokeApiKey);

module.exports = router; 