const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { 
  verifyJwtToken, 
  hashApiKey, 
  logSecurityEvent, 
  getClientIp,
  createRateLimiter 
} = require('../utils/securityUtils');

// Rate limiters - Disabled for development
const isProduction = process.env.NODE_ENV === 'production';
const loginRateLimiter = isProduction ? createRateLimiter(5, 15 * 60 * 1000) : null; // 5 attempts per 15 minutes
const apiKeyRateLimiter = isProduction ? createRateLimiter(100, 60 * 1000) : null; // 100 requests per minute

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET environment variable is not set');
    return res.status(500).json({ message: 'Server configuration error' });
  }

  try {
    const decoded = verifyJwtToken(token);
    if (!decoded) {
      return res.status(403).json({ message: 'Invalid token.' });
    }
    
    req.user = decoded;
    
    // Log successful authentication
    await logSecurityEvent(
      'authentication_success',
      { method: 'jwt_token' },
      decoded.id,
      getClientIp(req),
      req.headers['user-agent']
    );
    
    next();
  } catch (error) {
    // Log failed authentication
    await logSecurityEvent(
      'authentication_failure',
      { method: 'jwt_token', error: error.message },
      null,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    
    res.status(403).json({ message: 'Invalid token.' });
  }
};

// Authenticate API key
const authenticateApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
  
  if (!apiKey) {
    return res.status(401).json({ message: 'API key required.' });
  }

  try {
    const keyHash = hashApiKey(apiKey);
    
    // Check if API key exists and is active
    const [rows] = await pool.query(
      'SELECT id, user_id, permissions, expires_at FROM api_keys WHERE key_hash = ? AND is_active = TRUE',
      [keyHash]
    );
    
    if (rows.length === 0) {
      await logSecurityEvent(
        'api_key_invalid',
        { key_hash: keyHash.substring(0, 8) + '...' },
        null,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid API key.' });
    }
    
    const apiKeyData = rows[0];
    
    // Check if API key is expired
    if (apiKeyData.expires_at && new Date() > new Date(apiKeyData.expires_at)) {
      await logSecurityEvent(
        'api_key_expired',
        { key_id: apiKeyData.id },
        apiKeyData.user_id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'API key expired.' });
    }
    
    // Rate limiting for API keys (only in production)
    if (isProduction && apiKeyRateLimiter) {
    const identifier = `api_key_${apiKeyData.id}`;
    if (!apiKeyRateLimiter(identifier)) {
      await logSecurityEvent(
        'api_key_rate_limited',
        { key_id: apiKeyData.id },
        apiKeyData.user_id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(429).json({ message: 'Rate limit exceeded.' });
      }
    }
    
    // Update last used timestamp
    await pool.query(
      'UPDATE api_keys SET last_used = CURRENT_TIMESTAMP WHERE id = ?',
      [apiKeyData.id]
    );
    
    req.apiKey = apiKeyData;
    req.user = { id: apiKeyData.user_id, role: 'api_user' };
    
    // Log successful API key usage
    await logSecurityEvent(
      'api_key_used',
      { key_id: apiKeyData.id, endpoint: req.path },
      apiKeyData.user_id,
      getClientIp(req),
      req.headers['user-agent']
    );
    
    next();
  } catch (error) {
    console.error('API key authentication error:', error);
    await logSecurityEvent(
      'api_key_error',
      { error: error.message },
      null,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    res.status(500).json({ message: 'Authentication error.' });
  }
};

// Authenticate with either JWT token or API key
const authenticateAny = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const apiKey = req.headers['x-api-key'];
  
  if (apiKey) {
    return authenticateApiKey(req, res, next);
  } else if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateToken(req, res, next);
  } else {
    return res.status(401).json({ message: 'Authentication required.' });
  }
};

// Verify refresh token
const verifyRefreshToken = async (req, res, next) => {
  const { refreshToken } = req.body;
  
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token required.' });
  }

  try {
    // Check if refresh token exists and is valid
    const [rows] = await pool.query(
      'SELECT user_id, expires_at, is_revoked FROM refresh_tokens WHERE token = ?',
      [refreshToken]
    );
    
    if (rows.length === 0) {
      await logSecurityEvent(
        'refresh_token_invalid',
        { token_hash: refreshToken.substring(0, 8) + '...' },
        null,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Invalid refresh token.' });
    }
    
    const tokenData = rows[0];
    
    if (tokenData.is_revoked) {
      await logSecurityEvent(
        'refresh_token_revoked',
        { user_id: tokenData.user_id },
        tokenData.user_id,
        getClientIp(req),
        req.headers['user-agent'],
        false
      );
      return res.status(401).json({ message: 'Refresh token revoked.' });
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
      return res.status(401).json({ message: 'Refresh token expired.' });
    }
    
    req.refreshTokenData = tokenData;
    next();
  } catch (error) {
    console.error('Refresh token verification error:', error);
    res.status(500).json({ message: 'Token verification error.' });
  }
};

const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ message: 'Forbidden: No role specified' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    }
    next();
  };
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Rate limiting middleware for login attempts (only in production)
const rateLimitLogin = (req, res, next) => {
  if (!isProduction || !loginRateLimiter) {
    return next(); // Skip rate limiting in development
  }
  
  const identifier = req.body.email || getClientIp(req);
  
  if (!loginRateLimiter(identifier)) {
    logSecurityEvent(
      'login_rate_limited',
      { identifier },
      null,
      getClientIp(req),
      req.headers['user-agent'],
      false
    );
    return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
  }
  
  next();
};

module.exports = {
  authenticateToken,
  authenticateApiKey,
  authenticateAny,
  verifyRefreshToken,
  isAdmin,
  authorizeRole,
  rateLimitLogin
}; 