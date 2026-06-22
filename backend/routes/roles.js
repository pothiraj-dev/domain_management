const express = require('express');
const router = express.Router();
const {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getAllPermissions,
  getModulesAndActions,
  updateRolePermissions
} = require('../controllers/rolesController');
const { authenticateToken } = require('../middleware/auth');
const { requireRead, requireManage } = require('../middleware/permissions');

// Apply authentication to all routes
router.use(authenticateToken);

// Get all roles
router.get('/', requireRead('roles'), getAllRoles);

// Get modules and actions (must come before /:id route)
router.get('/modules-actions', requireRead('roles'), getModulesAndActions);

// Get all available permissions (must come before /:id route)
router.get('/permissions', requireRead('roles'), getAllPermissions);

// Get role by ID with permissions
router.get('/:id', requireRead('roles'), getRoleById);

// Create new role
router.post('/', requireManage('roles'), createRole);

// Update role
router.put('/:id', requireManage('roles'), updateRole);

// Update role permissions (must come before /:id route)
router.put('/:id/permissions', requireManage('roles'), updateRolePermissions);

// Delete role
router.delete('/:id', requireManage('roles'), deleteRole);

module.exports = router; 