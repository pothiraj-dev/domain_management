import React from 'react';
import { useSelector } from 'react-redux';
import { 
  canCreate, 
  canUpdate, 
  canDelete, 
  canExport, 
  canEmail, 
  canViewHistory, 
  canManage,
  hasPermission,
  MODULES 
} from '../services/permissions';

// PermissionGuard component for conditional rendering
const PermissionGuard = ({ 
  children, 
  module, 
  permission, 
  fallback = null,
  requireAll = false,
  permissions = []
}) => {
  const { permissions: userPermissions, user } = useSelector((state) => state.auth);

  if (!userPermissions || !module) {
    return fallback;
  }

  // Check single permission
  if (permission) {
    const hasAccess = hasPermission(userPermissions, module, permission);
    return hasAccess ? children : fallback;
  }

  // Check multiple permissions
  if (permissions.length > 0) {
    const hasAccess = requireAll 
      ? permissions.every(perm => hasPermission(userPermissions, module, perm))
      : permissions.some(perm => hasPermission(userPermissions, module, perm));
    return hasAccess ? children : fallback;
  }

  return fallback;
};

// Specific permission guards for common operations
export const CreateGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="create" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const UpdateGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="update" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const DeleteGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="delete" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const ExportGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="export" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const EmailGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="email" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const HistoryGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="history" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const ManageGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="manage" fallback={fallback}>
    {children}
  </PermissionGuard>
);

// CRUD operation guards
export const ReadGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="read" fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const WriteGuard = ({ children, module, fallback = null }) => (
  <PermissionGuard module={module} permission="write" fallback={fallback}>
    {children}
  </PermissionGuard>
);

// Module-specific guards
export const DomainsGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.DOMAINS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const OrganizationsGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.ORGANIZATIONS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const UsersGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.USERS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const RolesGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.ROLES} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const TasksGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.TASKS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const ReportsGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.REPORTS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const RegistrarsGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.REGISTRARS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export const TimeLogsGuard = ({ children, permission, fallback = null }) => (
  <PermissionGuard module={MODULES.TIME_LOGS} permission={permission} fallback={fallback}>
    {children}
  </PermissionGuard>
);

export default PermissionGuard; 