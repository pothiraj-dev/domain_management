import apiService from './api';

// Permission types
export const PERMISSIONS = {
  READ: 'read',
  WRITE: 'write',
  DELETE: 'delete',
  CREATE: 'create',
  UPDATE: 'update',
  EXPORT: 'export',
  EMAIL: 'email',
  HISTORY: 'history',
  MANAGE: 'manage'
};

// Module names
export const MODULES = {
  DASHBOARD: 'dashboard',
  ORGANIZATIONS: 'organizations',
  REGISTRARS: 'registrars',
  DOMAINS: 'domains',
  TASKS: 'tasks',
  USERS: 'users',
  ROLES: 'roles',
  TIME_LOGS: 'time_logs',
  ACTIVITY_LOGS: 'activity_logs',
  SETTINGS: 'settings',
  CHAT: 'chat',
  REPORTS: 'reports'
};

// Menu items with their corresponding modules
export const MENU_ITEMS = [
  { text: 'Dashboard', icon: 'DashboardIcon', path: '/', module: MODULES.DASHBOARD },
  { text: 'Organizations', icon: 'BusinessIcon', path: '/organizations', module: MODULES.ORGANIZATIONS },
  { text: 'Registrars', icon: 'BusinessIcon', path: '/registrars', module: MODULES.REGISTRARS },
  { text: 'Domains', icon: 'DomainIcon', path: '/domains', module: MODULES.DOMAINS },
  { text: 'Users', icon: 'PeopleIcon', path: '/users', module: MODULES.USERS },
  { text: 'Roles', icon: 'PeopleIcon', path: '/roles', module: MODULES.ROLES },
  { text: 'Activity Logs', icon: 'HistoryIcon', path: '/activity-logs', module: MODULES.ACTIVITY_LOGS },
  { text: 'Chat', icon: 'ChatIcon', path: '/chat', module: MODULES.CHAT },
  { text: 'SMTP Settings', icon: 'SettingsIcon', path: '/settings', module: MODULES.SETTINGS },
  { text: '2FA Settings', icon: 'AdminPanelSettingsIcon', path: '/admin-settings', module: MODULES.SETTINGS, adminOnly: true },
];

// Get default permissions based on role
export const getDefaultPermissions = (role) => {
  switch (role) {
    case 'admin':
      return {
        [MODULES.DASHBOARD]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.EXPORT],
        [MODULES.ORGANIZATIONS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY],
        [MODULES.REGISTRARS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY],
        [MODULES.DOMAINS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.EMAIL, PERMISSIONS.HISTORY],
        [MODULES.USERS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY, PERMISSIONS.MANAGE],
        [MODULES.ROLES]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.DELETE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY, PERMISSIONS.MANAGE],
        [MODULES.ACTIVITY_LOGS]: [PERMISSIONS.READ, PERMISSIONS.EXPORT],
        [MODULES.CHAT]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE],
        [MODULES.SETTINGS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.UPDATE, PERMISSIONS.MANAGE],
      };
    case 'manager':
      return {
        [MODULES.DASHBOARD]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.EXPORT],
        [MODULES.ORGANIZATIONS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY],
        [MODULES.REGISTRARS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.HISTORY],
        [MODULES.DOMAINS]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE, PERMISSIONS.EXPORT, PERMISSIONS.EMAIL, PERMISSIONS.HISTORY],
        [MODULES.ACTIVITY_LOGS]: [PERMISSIONS.READ, PERMISSIONS.EXPORT],
        [MODULES.CHAT]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE],
        [MODULES.SETTINGS]: [PERMISSIONS.READ, PERMISSIONS.WRITE],
      };
    case 'user':
    default:
      return {
        [MODULES.DASHBOARD]: [PERMISSIONS.READ],
        [MODULES.ORGANIZATIONS]: [PERMISSIONS.READ],
        [MODULES.REGISTRARS]: [PERMISSIONS.READ],
        [MODULES.DOMAINS]: [PERMISSIONS.READ],
        [MODULES.ACTIVITY_LOGS]: [PERMISSIONS.READ],
        [MODULES.CHAT]: [PERMISSIONS.READ, PERMISSIONS.WRITE, PERMISSIONS.CREATE, PERMISSIONS.UPDATE],
        [MODULES.SETTINGS]: [PERMISSIONS.READ],
      };
  }
};

// Check if user has permission for a specific module and action
export const hasPermission = (userPermissions, module, permission) => {
  if (!userPermissions || !module) return false;
  
  const modulePermissions = userPermissions[module];
  if (!modulePermissions) return false;
  
  return modulePermissions.includes(permission);
};

// Check if user has any permission for a module (for menu visibility)
export const hasAnyPermission = (userPermissions, module) => {
  if (!userPermissions || !module) return false;
  
  const modulePermissions = userPermissions[module];
  if (!modulePermissions) return false;
  
  return modulePermissions.length > 0;
};

// Get accessible menu items based on user permissions
export const getAccessibleMenuItems = (userPermissions, userRole = null) => {
  return MENU_ITEMS.filter(item => {
    // Check if user has permission for the module
    const hasModulePermission = hasAnyPermission(userPermissions, item.module);
    
    // If item is admin-only, also check if user is admin
    if (item.adminOnly) {
      return hasModulePermission && userRole === 'admin';
    }
    
    return hasModulePermission;
  });
};

// Check if user can perform an action (read, write, delete, etc.)
export const canPerformAction = (userPermissions, module, action) => {
  return hasPermission(userPermissions, module, action);
};

// Check if user can create new items
export const canCreate = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.CREATE) || 
         hasPermission(userPermissions, module, PERMISSIONS.WRITE);
};

// Check if user can edit/update items
export const canUpdate = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.UPDATE) || 
         hasPermission(userPermissions, module, PERMISSIONS.WRITE);
};

// Check if user can delete items
export const canDelete = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.DELETE);
};

// Check if user can export data
export const canExport = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.EXPORT);
};

// Check if user can send emails
export const canEmail = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.EMAIL);
};

// Check if user can view history
export const canViewHistory = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.HISTORY);
};

// Check if user can manage (admin-level operations)
export const canManage = (userPermissions, module) => {
  return hasPermission(userPermissions, module, PERMISSIONS.MANAGE);
};

// Get all permissions for a module
export const getModulePermissions = (userPermissions, module) => {
  if (!userPermissions || !module) return [];
  return userPermissions[module] || [];
};

// Check if user has admin-level access
export const isAdmin = (userRole) => {
  return userRole === 'admin';
};

// Check if user has manager-level access
export const isManager = (userRole) => {
  return userRole === 'manager' || userRole === 'admin';
};

// Get user permissions from backend with fallback to role-based permissions
export const getUserPermissionsWithFallback = async (userId, userRole) => {
  try {
    const response = await apiService.get(`/api/user-management/permissions/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching user permissions from backend, using role-based fallback:', error);
    // Fall back to role-based permissions if backend fails
    return getDefaultPermissions(userRole);
  }
}; 