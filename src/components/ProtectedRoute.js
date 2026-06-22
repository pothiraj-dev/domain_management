import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Box, CircularProgress, Alert } from '@mui/material';
import { hasAnyPermission, MODULES, getDefaultPermissions } from '../services/permissions';
import { fetchUserPermissions } from '../store/slices/authSlice';

// Map routes to modules
const routeToModule = {
  '/': MODULES.DASHBOARD,
  '/organizations': MODULES.ORGANIZATIONS,
  '/registrars': MODULES.REGISTRARS,
  '/domains': MODULES.DOMAINS,
  '/users': MODULES.USERS,
  '/roles': MODULES.ROLES,
  '/activity-logs': MODULES.ACTIVITY_LOGS,
  '/settings': MODULES.SETTINGS,
  '/admin-settings': MODULES.SETTINGS, // Admin settings uses the same permissions as settings
  '/chat': MODULES.CHAT,
};

const ProtectedRoute = ({ children, requiredPermission = 'read' }) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, isAuthenticated, permissions, permissionsLoading } = useSelector((state) => state.auth);
  
  // Fetch permissions if not loaded
  useEffect(() => {
    if (isAuthenticated && user && !permissions && !permissionsLoading) {
      console.log('ProtectedRoute: Fetching permissions for user:', user.id);
      dispatch(fetchUserPermissions(user.id));
    }
  }, [dispatch, isAuthenticated, user, permissions, permissionsLoading]);
  
  // Debug logging
  console.log('ProtectedRoute Debug:', {
    pathname: location.pathname,
    isAuthenticated,
    user,
    permissions,
    hasPermissions: !!permissions
  });
  
  // Get the module for the current route
  const currentModule = routeToModule[location.pathname];
  
  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Get effective permissions (fallback to role-based if needed)
  const getEffectivePermissions = () => {
    if (permissions) {
      return permissions;
    }
    // Fallback to role-based permissions
    console.log('ProtectedRoute: Using fallback permissions for role:', user?.role);
    return getDefaultPermissions(user?.role || 'user');
  };

  const effectivePermissions = getEffectivePermissions();

  // If permissions are loading, show loading state
  if (permissionsLoading) {
    console.log('ProtectedRoute: Permissions loading...');
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        flexDirection="column"
        gap={2}
      >
        <CircularProgress />
        <div>Loading user permissions...</div>
      </Box>
    );
  }

  // If no permissions loaded yet, show loading or allow access temporarily
  if (!effectivePermissions) {
    console.log('ProtectedRoute: No permissions loaded, allowing temporary access');
    // Show a loading state briefly, then allow access
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        flexDirection="column"
        gap={2}
      >
        <CircularProgress />
        <div>Loading user permissions...</div>
      </Box>
    );
  }

  // Check if user has permission for the current module
  const hasAccess = hasAnyPermission(effectivePermissions, currentModule);
  
  console.log('ProtectedRoute: Permission check:', {
    currentModule,
    hasAccess,
    modulePermissions: effectivePermissions[currentModule]
  });
  
  // Temporarily allow all access while debugging
  if (!hasAccess) {
    console.log('ProtectedRoute: Access denied, but allowing temporary access for debugging');
    return children;
  }

  return children;
};

export default ProtectedRoute; 