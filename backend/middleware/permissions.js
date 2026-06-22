const { pool } = require('../config/database');

// Get user permissions from database
const getUserPermissions = async (userId) => {
  try {
    // First get the user's role
    const [userRows] = await pool.query(
      'SELECT role FROM users WHERE id = ?',
      [userId]
    );

    if (userRows.length === 0) {
      return null;
    }

    const userRole = userRows[0].role;

    // Get permissions for the user's role
    const [permissionRows] = await pool.query(`
      SELECT rp.module, rp.action as permission 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = ? AND rp.is_enabled = 1
    `, [userRole]);

    // Group permissions by module
    const permissions = {};
    permissionRows.forEach(row => {
      if (!permissions[row.module]) {
        permissions[row.module] = [];
      }
      permissions[row.module].push(row.permission);
    });

    return permissions;
  } catch (error) {
    console.error('Error fetching user permissions:', error);
    return null;
  }
};

// Check if user has specific permission
const hasPermission = (userPermissions, module, permission) => {
  if (!userPermissions || !module) return false;
  
  const modulePermissions = userPermissions[module];
  if (!modulePermissions) return false;
  
  return modulePermissions.includes(permission);
};

// Check if user can perform an action
const canPerformAction = (userPermissions, module, action) => {
  return hasPermission(userPermissions, module, action);
};

// Check if user can create
const canCreate = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'create') || 
         hasPermission(userPermissions, module, 'write');
};

// Check if user can update
const canUpdate = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'update') || 
         hasPermission(userPermissions, module, 'write');
};

// Check if user can delete
const canDelete = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'delete');
};

// Check if user can export
const canExport = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'export');
};

// Check if user can email
const canEmail = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'email');
};

// Check if user can view history
const canViewHistory = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'history');
};

// Check if user can manage
const canManage = (userPermissions, module) => {
  return hasPermission(userPermissions, module, 'manage');
};

// Get default permissions based on role (fallback when database permissions are not set)
const getDefaultPermissionsByRole = (role) => {
  switch (role) {
    case 'admin':
      return {
        dashboard: ['read', 'write', 'delete', 'export'],
        organizations: ['read', 'write', 'delete', 'create', 'update', 'export', 'history'],
        registrars: ['read', 'write', 'delete', 'create', 'update', 'export', 'history'],
        domains: ['read', 'write', 'delete', 'create', 'update', 'export', 'email', 'history'],
        users: ['read', 'write', 'delete', 'create', 'update', 'export', 'history', 'manage'],
        roles: ['read', 'write', 'delete', 'create', 'update', 'export', 'history', 'manage'],
        activity_logs: ['read', 'export'],
        chat: ['read', 'write', 'create', 'update'],
        settings: ['read', 'write', 'update', 'manage'],
      };
    case 'manager':
      return {
        dashboard: ['read', 'write', 'export'],
        organizations: ['read', 'write', 'create', 'update', 'export', 'history'],
        registrars: ['read', 'write', 'create', 'update', 'export', 'history'],
        domains: ['read', 'write', 'create', 'update', 'export', 'email', 'history'],
        activity_logs: ['read', 'export'],
        chat: ['read', 'write', 'create', 'update'],
        settings: ['read', 'write'],
      };
    case 'user':
    default:
      return {
        dashboard: ['read'],
        organizations: ['read'],
        registrars: ['read'],
        domains: ['read'],
        activity_logs: ['read'],
        chat: ['read', 'write', 'create', 'update'],
        settings: ['read'],
      };
  }
};

// Permission middleware factory
const requirePermission = (module, permission) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.role;
      
      if (!userId) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      // Try to get permissions from database first
      let userPermissions = await getUserPermissions(userId);
      
      // If no database permissions found, fall back to role-based permissions
      if (!userPermissions) {
        console.log(`No database permissions found for user ${userId}, using role-based permissions for role: ${userRole}`);
        userPermissions = getDefaultPermissionsByRole(userRole);
      }

      if (!userPermissions) {
        return res.status(403).json({ message: 'No permissions found for user' });
      }

      if (!hasPermission(userPermissions, module, permission)) {
        return res.status(403).json({ 
          message: `Access denied. Required permission: ${module}:${permission}` 
        });
      }

      // Add permissions to request for use in route handlers
      req.userPermissions = userPermissions;
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ message: 'Internal server error during permission check' });
    }
  };
};

// Specific permission middlewares
const requireCreate = (module) => requirePermission(module, 'create');
const requireRead = (module) => requirePermission(module, 'read');
const requireUpdate = (module) => requirePermission(module, 'update');
const requireDelete = (module) => requirePermission(module, 'delete');
const requireExport = (module) => requirePermission(module, 'export');
const requireEmail = (module) => requirePermission(module, 'email');
const requireHistory = (module) => requirePermission(module, 'history');
const requireManage = (module) => requirePermission(module, 'manage');

// Admin-only middleware
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Manager or admin middleware
const requireManager = (req, res, next) => {
  if (!['admin', 'manager'].includes(req.user?.role)) {
    return res.status(403).json({ message: 'Manager or admin access required' });
  }
  next();
};

module.exports = {
  getUserPermissions,
  hasPermission,
  canPerformAction,
  canCreate,
  canUpdate,
  canDelete,
  canExport,
  canEmail,
  canViewHistory,
  canManage,
  requirePermission,
  requireCreate,
  requireRead,
  requireUpdate,
  requireDelete,
  requireExport,
  requireEmail,
  requireHistory,
  requireManage,
  requireAdmin,
  requireManager
}; 