const { logSecurityEvent, getClientIp } = require('../utils/securityUtils');

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: getClientIp(req),
    userAgent: req.headers['user-agent']
  });

  // Log security event for errors
  logSecurityEvent(
    'server_error',
    {
      error: err.message,
      url: req.url,
      method: req.method,
      stack: err.stack?.split('\n').slice(0, 3).join('\n') // First 3 lines of stack
    },
    req.user?.id,
    getClientIp(req),
    req.headers['user-agent'],
    false
  );

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation error',
      errors: err.errors || err.message
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      message: 'Unauthorized access'
    });
  }

  if (err.name === 'ForbiddenError') {
    return res.status(403).json({
      message: 'Access forbidden'
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'Duplicate entry - this record already exists'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      message: 'Referenced record does not exist'
    });
  }

  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(400).json({
      message: 'Cannot delete - this record is referenced by other records'
    });
  }

  // Handle database connection errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    return res.status(503).json({
      message: 'Database connection error - please try again later'
    });
  }

  // Handle timeout errors
  if (err.code === 'ETIMEDOUT') {
    return res.status(408).json({
      message: 'Request timeout - please try again'
    });
  }

  // Default error response
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    message: process.env.NODE_ENV === 'production' 
      ? 'An error occurred while processing your request' 
      : message,
    ...(process.env.NODE_ENV !== 'production' && { 
      stack: err.stack,
      details: err
    })
  });
};

// 404 handler for unmatched routes
const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: `Route ${req.method} ${req.url} not found`
  });
};

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler
}; 