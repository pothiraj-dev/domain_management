import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getUserPermissions } from '../../services/permissionsApi';

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  loading: false,
  error: null,
  permissions: null,
  permissionsLoading: false,
};

// Async thunk to fetch user permissions
export const fetchUserPermissions = createAsyncThunk(
  'auth/fetchUserPermissions',
  async (userId) => {
    const permissions = await getUserPermissions(userId);
    return permissions;
  }
);

// Get default permissions based on role (inline to avoid circular dependency)
const getDefaultPermissions = (role) => {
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

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      // Don't set default permissions immediately - wait for API fetch
      state.permissions = null;
      localStorage.setItem('token', action.payload.token);
      localStorage.setItem('user', JSON.stringify(action.payload.user));
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.permissions = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    setPermissions: (state, action) => {
      state.permissions = action.payload;
    },
    clearPermissions: (state) => {
      state.permissions = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserPermissions.pending, (state) => {
        state.permissionsLoading = true;
      })
      .addCase(fetchUserPermissions.fulfilled, (state, action) => {
        state.permissionsLoading = false;
        if (action.payload) {
          state.permissions = action.payload;
          console.log('✅ Permissions fetched from API:', action.payload);
        } else {
          // Only use default permissions if API returns null
          console.log('⚠️ API returned null, using default permissions for role:', state.user?.role);
          state.permissions = getDefaultPermissions(state.user?.role);
        }
      })
      .addCase(fetchUserPermissions.rejected, (state, action) => {
        state.permissionsLoading = false;
        console.error('Failed to fetch permissions:', action.error);
        // Only use default permissions if we don't have any permissions yet
        if (!state.permissions) {
          console.log('⚠️ Using default permissions due to fetch failure for role:', state.user?.role);
          state.permissions = getDefaultPermissions(state.user?.role);
        }
      });
  },
});

export const { loginStart, loginSuccess, loginFailure, logout, setPermissions, clearPermissions } = authSlice.actions;
export default authSlice.reducer; 