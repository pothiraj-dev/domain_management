const { pool } = require('../config/database');
const { 
  generateApiKey, 
  hashApiKey, 
  logSecurityEvent, 
  getClientIp 
} = require('../utils/securityUtils');

// Create new API key
const createApiKey = async (req, res) => {
  try {
    const { name, permissions, expiresAt } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ message: 'API key name is required' });
    }

    // Generate API key
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);

    // Set expiry date (optional)
    let expiryDate = null;
    if (expiresAt) {
      expiryDate = new Date(expiresAt);
      if (isNaN(expiryDate.getTime())) {
        return res.status(400).json({ message: 'Invalid expiry date' });
      }
    }

    // Insert API key
    const [result] = await pool.query(
      'INSERT INTO api_keys (name, key_hash, user_id, permissions, expires_at) VALUES (?, ?, ?, ?, ?)',
      [name, keyHash, userId, JSON.stringify(permissions || []), expiryDate]
    );

    // Log API key creation
    await logSecurityEvent(
      'api_key_created',
      { key_id: result.insertId, name },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({
      message: 'API key created successfully',
      apiKey: {
        id: result.insertId,
        name,
        key: apiKey, // Only returned once
        permissions: permissions || [],
        expiresAt: expiryDate,
        createdAt: new Date()
      }
    });

  } catch (error) {
    console.error('Create API key error:', error);
    res.status(500).json({ message: 'Failed to create API key' });
  }
};

// List API keys for user
const listApiKeys = async (req, res) => {
  try {
    const userId = req.user.id;

    const [apiKeys] = await pool.query(
      'SELECT id, name, permissions, is_active, last_used, expires_at, created_at FROM api_keys WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    // Parse permissions JSON
    const formattedApiKeys = apiKeys.map(key => ({
      ...key,
      permissions: JSON.parse(key.permissions || '[]')
    }));

    res.json({
      apiKeys: formattedApiKeys
    });

  } catch (error) {
    console.error('List API keys error:', error);
    res.status(500).json({ message: 'Failed to list API keys' });
  }
};

// Revoke API key
const revokeApiKey = async (req, res) => {
  try {
    const { keyId } = req.params;
    const userId = req.user.id;

    // Check if API key exists and belongs to user
    const [apiKeys] = await pool.query(
      'SELECT id, name FROM api_keys WHERE id = ? AND user_id = ?',
      [keyId, userId]
    );

    if (apiKeys.length === 0) {
      return res.status(404).json({ message: 'API key not found' });
    }

    // Revoke API key
    await pool.query(
      'UPDATE api_keys SET is_active = FALSE WHERE id = ?',
      [keyId]
    );

    // Log API key revocation
    await logSecurityEvent(
      'api_key_revoked',
      { key_id: keyId, name: apiKeys[0].name },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: 'API key revoked successfully' });

  } catch (error) {
    console.error('Revoke API key error:', error);
    res.status(500).json({ message: 'Failed to revoke API key' });
  }
};

// Get API key details
const getApiKeyDetails = async (req, res) => {
  try {
    const { keyId } = req.params;
    const userId = req.user.id;

    const [apiKeys] = await pool.query(
      'SELECT id, name, permissions, is_active, last_used, expires_at, created_at FROM api_keys WHERE id = ? AND user_id = ?',
      [keyId, userId]
    );

    if (apiKeys.length === 0) {
      return res.status(404).json({ message: 'API key not found' });
    }

    const apiKey = apiKeys[0];

    res.json({
      apiKey: {
        ...apiKey,
        permissions: JSON.parse(apiKey.permissions || '[]')
      }
    });

  } catch (error) {
    console.error('Get API key details error:', error);
    res.status(500).json({ message: 'Failed to get API key details' });
  }
};

// Update API key
const updateApiKey = async (req, res) => {
  try {
    const { keyId } = req.params;
    const { name, permissions, expiresAt } = req.body;
    const userId = req.user.id;

    // Check if API key exists and belongs to user
    const [apiKeys] = await pool.query(
      'SELECT id, name FROM api_keys WHERE id = ? AND user_id = ?',
      [keyId, userId]
    );

    if (apiKeys.length === 0) {
      return res.status(404).json({ message: 'API key not found' });
    }

    // Prepare update data
    const updateData = {};
    const updateValues = [];

    if (name !== undefined) {
      updateData.name = name;
      updateValues.push(name);
    }

    if (permissions !== undefined) {
      updateData.permissions = JSON.stringify(permissions);
      updateValues.push(JSON.stringify(permissions));
    }

    if (expiresAt !== undefined) {
      if (expiresAt === null) {
        updateData.expires_at = null;
        updateValues.push(null);
      } else {
        const expiryDate = new Date(expiresAt);
        if (isNaN(expiryDate.getTime())) {
          return res.status(400).json({ message: 'Invalid expiry date' });
        }
        updateData.expires_at = expiryDate;
        updateValues.push(expiryDate);
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    // Build update query
    const updateFields = Object.keys(updateData).map(field => `${field} = ?`).join(', ');
    updateValues.push(keyId);

    await pool.query(
      `UPDATE api_keys SET ${updateFields} WHERE id = ?`,
      updateValues
    );

    // Log API key update
    await logSecurityEvent(
      'api_key_updated',
      { key_id: keyId, updates: Object.keys(updateData) },
      userId,
      getClientIp(req),
      req.headers['user-agent']
    );

    res.json({ message: 'API key updated successfully' });

  } catch (error) {
    console.error('Update API key error:', error);
    res.status(500).json({ message: 'Failed to update API key' });
  }
};

// Get API key usage statistics
const getApiKeyStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [stats] = await pool.query(
      `SELECT 
        COUNT(*) as total_keys,
        SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) as active_keys,
        SUM(CASE WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 1 ELSE 0 END) as expired_keys,
        SUM(CASE WHEN last_used IS NOT NULL THEN 1 ELSE 0 END) as used_keys
      FROM api_keys 
      WHERE user_id = ?`,
      [userId]
    );

    res.json({
      stats: stats[0]
    });

  } catch (error) {
    console.error('Get API key stats error:', error);
    res.status(500).json({ message: 'Failed to get API key statistics' });
  }
};

module.exports = {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  getApiKeyDetails,
  updateApiKey,
  getApiKeyStats
}; 