const { body, param, query, validationResult } = require('express-validator');
const { pool } = require('../config/database');

// Generic validation result handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User validation rules
const validateUser = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  
  body('password')
    .optional({ checkFalsy: true })
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('role')
    .optional()
    .isString()
    .withMessage('Role must be a string'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive'])
    .withMessage('Status must be either active or inactive'),
  
  handleValidationErrors
];

// User creation validation rules (password is required)
const validateUserCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/^(?=.*[A-Z])/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/^(?=.*\d)/)
    .withMessage('Password must contain at least one number'),
  
  body('role')
    .optional()
    .isString()
    .withMessage('Role must be a string'),
  
  handleValidationErrors
];

// Domain validation rules
const validateDomain = [
  body('domain_name')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Domain name must be between 3 and 255 characters')
    .matches(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    .withMessage('Must be a valid domain name'),
  
  body('purchase_date')
    .isISO8601()
    .withMessage('Purchase date must be a valid date'),
  
  body('expiry_date')
    .isISO8601()
    .withMessage('Expiry date must be a valid date'),
  
  body('registrar_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Registrar ID must be a positive integer'),
  
  body('organization_id')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('Organization ID must be a positive integer'),
  
  body('order_id')
    .optional()
    .isString()
    .withMessage('Order ID must be a string'),
  
  body('status')
    .optional()
    .isIn(['active', 'expired', 'pending', 'expiring'])
    .withMessage('Status must be one of: active, expired, pending, expiring'),
  
  handleValidationErrors
];

// Task validation rules
const validateTask = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Title must be between 1 and 255 characters'),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('status')
    .optional()
    .isIn(['pending', 'in_progress', 'completed'])
    .withMessage('Status must be one of: pending, in_progress, completed'),
  
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be one of: low, medium, high'),
  
  body('due_date')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  
  body('assigned_to')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Assigned user ID must be a positive integer'),
  
  handleValidationErrors
];

// Time log validation rules
const validateTimeLog = [
  body('task_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Task ID must be a positive integer'),
  
  body('hours')
    .isFloat({ min: 0.1, max: 24 })
    .withMessage('Hours must be between 0.1 and 24'),
  
  body('date')
    .isISO8601()
    .withMessage('Date must be a valid date'),
  
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  
  handleValidationErrors
];

// Organization validation rules
const validateOrganization = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  
  body('contact_person')
    .optional()
    .isLength({ max: 255 })
    .withMessage('Contact person must not exceed 255 characters'),
  
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  
  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Must be a valid phone number'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive'])
    .withMessage('Status must be either active or inactive'),
  
  handleValidationErrors
];

// Registrar validation rules
const validateRegistrar = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),
  
  body('contact_person')
    .optional({ checkFalsy: true })
    .isLength({ max: 255 })
    .withMessage('Contact person must not exceed 255 characters'),
  
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),

  body('phone')
    .optional({ checkFalsy: true })
    .isLength({ min: 5, max: 50 })
    .withMessage('Must be a valid phone number'),
  
  body('notes')
    .optional({ checkFalsy: true })
    .isLength({ max: 2000 })
    .withMessage('Notes must not exceed 2000 characters'),

  body('status')
    .optional()
    .isIn(['active', 'inactive'])
    .withMessage('Status must be either active or inactive'),
  
  handleValidationErrors
];

// ID parameter validation
const validateId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer'),
  
  handleValidationErrors
];

// Query parameter validation for pagination
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  handleValidationErrors
];

module.exports = {
  validateUser,
  validateUserCreation,
  validateDomain,
  validateTask,
  validateTimeLog,
  validateOrganization,
  validateRegistrar,
  validateId,
  validatePagination,
  handleValidationErrors
}; 