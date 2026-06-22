import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Snackbar,
  CircularProgress,
  IconButton,
  Tooltip,
  Grid,
  Card,
  CardContent,
  CardActions,
  ToggleButton,
  ToggleButtonGroup,
  InputAdornment,
  Chip
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, ViewList as ViewListIcon, ViewModule as ViewModuleIcon, Search as SearchIcon } from '@mui/icons-material';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { 
  CreateGuard, 
  UpdateGuard, 
  DeleteGuard, 
  UsersGuard 
} from '../components/PermissionGuard';
import { MODULES } from '../services/permissions';

const getStatusChipProps = (status) => {
  switch (status) {
    case 'active':
      return { label: 'Active', color: 'success' };
    case 'inactive':
      return { label: 'Inactive', color: 'warning' };
    default:
      return { label: 'Unknown', color: 'default' };
  }
};

function Users() {
  const { permissions } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [roles, setRoles] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [isEdit, setIsEdit] = useState(false);
  const [viewMode, setViewMode] = useState('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [formData, setFormData] = useState({
    id: '',
    email: '',
    password: '',
    name: '',
    role: 'user',
    status: 'active'
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const nameRef = useRef();
  const emailRef = useRef();
  const passwordRef = useRef();

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch users';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get('/roles');
      setRoles(response.data);
    } catch (error) {
      console.error('Error fetching roles:', error);
      // Fallback to default roles if API fails
      setRoles([
        { id: 1, name: 'user', description: 'Standard user with limited permissions' },
        { id: 2, name: 'admin', description: 'Full system administrator with all permissions' }
      ]);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const response = await api.get('/organizations');
      setOrganizations(response.data);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch organizations';
      setError(errorMessage);
      // Don't fail the entire page if organizations fail to load
      setOrganizations([]);
    }
  };

  const handleOpen = (user = null) => {
    setOpen(true);
    setError('');
    setFieldErrors({});
    setSubmitLoading(false);
    
    if (user) {
      setIsEdit(true);
      setFormData({
        id: user.id,
        email: user.email,
        password: '', // Don't show password when editing
        name: user.name,
        role: user.role,
        status: user.status || 'active'
      });
    } else {
      setIsEdit(false);
      setFormData({
        id: '',
        email: '',
        password: '',
        name: '',
        role: 'user',
        status: 'active'
      });
    }
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
    setFieldErrors({});
    setSubmitLoading(false);
    setIsEdit(false);
    // Reset form data
    setFormData({
      id: '',
      email: '',
      password: '',
      name: '',
      role: 'user',
      status: 'active'
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
    // Clear general error when user starts typing
    if (error) {
      setError('');
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!isEdit && !formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password && formData.password.length > 0) {
      if (formData.password.length < 8) {
        errors.password = 'Password must be at least 8 characters long';
      } else if (!/(?=.*[a-z])/.test(formData.password)) {
        errors.password = 'Password must contain at least one lowercase letter';
      } else if (!/(?=.*[A-Z])/.test(formData.password)) {
        errors.password = 'Password must contain at least one uppercase letter';
      } else if (!/(?=.*\d)/.test(formData.password)) {
        errors.password = 'Password must contain at least one number';
      }
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      // Focus the first error field
      if (fieldErrors.name && nameRef.current) nameRef.current.focus();
      else if (fieldErrors.email && emailRef.current) emailRef.current.focus();
      else if (fieldErrors.password && passwordRef.current) passwordRef.current.focus();
      return;
    }

    setSubmitLoading(true);
    setError('');
    setFieldErrors({});

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        role: formData.role,
        status: formData.status
      };
      
      if (!isEdit || formData.password) {
        payload.password = formData.password;
      }

      if (isEdit) {
        await api.put(`/users/${formData.id}`, payload);
        setSuccess('User updated successfully');
      } else {
        await api.post('/users', payload);
        setSuccess('User created successfully');
      }
      
      handleClose();
      fetchUsers();
    } catch (error) {
      console.error('Error saving user:', error);
      
      // Handle backend validation errors
      if (error.response?.data?.errors) {
        const backendFieldErrors = {};
        error.response.data.errors.forEach(err => {
          const fieldName = err.path || err.param || err.field;
          backendFieldErrors[fieldName] = err.msg;
        });
        setFieldErrors(backendFieldErrors);
        
        // Show a general error message for validation failures
        const errorMessages = error.response.data.errors.map(err => err.msg).join(', ');
        setError(`Validation failed: ${errorMessages}`);
        
        // Focus the first error field
        if (backendFieldErrors.name && nameRef.current) nameRef.current.focus();
        else if (backendFieldErrors.email && emailRef.current) emailRef.current.focus();
        else if (backendFieldErrors.password && passwordRef.current) passwordRef.current.focus();
      } else if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else {
        setError('An error occurred while saving the user. Please try again.');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (userId) => {
    if (!userId) {
      return;
    }

    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await api.delete(`/users/${userId}`);
        setSuccess('User deleted successfully');
        fetchUsers();
      } catch (error) {
        console.error('Error deleting user:', error);
        const errorMessage = error.response?.data?.message || 'Failed to delete user. Please try again.';
        setError(errorMessage);
      }
    }
  };

  const handleCloseSnackbar = () => {
    setError('');
    setSuccess('');
  };

  // Filtering logic
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Users
        </Typography>
        <CreateGuard module={MODULES.USERS}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>
            Add New User
          </Button>
        </CreateGuard>
      </Box>

      <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1, minWidth: '200px' }}>
          <TextField
            label="Search"
            variant="outlined"
            size="small"
            fullWidth
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
        </Box>
        <FormControl variant="outlined" size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Role</InputLabel>
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            label="Role"
          >
            <MenuItem value="all">All Roles</MenuItem>
            {roles.map((role) => (
              <MenuItem key={role.id} value={role.name}>{role.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(event, newViewMode) => {
            if (newViewMode !== null) {
              setViewMode(newViewMode);
            }
          }}
          aria-label="view mode"
        >
          <ToggleButton value="table" aria-label="table view">
            <ViewListIcon />
          </ToggleButton>
          <ToggleButton value="grid" aria-label="grid view">
            <ViewModuleIcon />
          </ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      {error && <Alert severity="error" onClose={handleCloseSnackbar} sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" onClose={handleCloseSnackbar} sx={{ mb: 2 }}>{success}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress size={60} />
        </Box>
      ) : (
        <>
          {/* Results count */}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Showing {filteredUsers.length} of {users.length} users
          </Typography>

          {/* Table View */}
          {viewMode === 'table' && (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow sx={{ '& th': { fontWeight: 'bold' } }}>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id} hover>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Chip 
                          label={user.role} 
                          size="small" 
                          color="primary" 
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip {...getStatusChipProps(user.status)} size="small" />
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                          <UpdateGuard module={MODULES.USERS}>
                            <Tooltip title="Edit User">
                              <IconButton onClick={() => handleOpen(user)} color="primary">
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                          </UpdateGuard>
                          <DeleteGuard module={MODULES.USERS}>
                            <Tooltip title="Delete User">
                              <IconButton onClick={() => handleDelete(user.id)} color="error">
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          </DeleteGuard>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Grid View */}
          {viewMode === 'grid' && (
            <Grid container spacing={3}>
              {filteredUsers.map((user) => (
                <Grid item xs={12} sm={6} md={4} key={user.id}>
                  <Card>
                    <CardContent sx={{ textAlign: 'center' }}>
                      <Typography variant="h6" gutterBottom>{user.name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {user.email}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 1 }}>
                        <Chip 
                          label={user.role} 
                          size="small" 
                          color="primary" 
                          variant="outlined"
                        />
                        <Chip {...getStatusChipProps(user.status)} size="small" />
                      </Box>
                    </CardContent>
                    <CardActions sx={{ justifyContent: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <UpdateGuard module={MODULES.USERS}>
                          <Tooltip title="Edit User">
                            <IconButton onClick={() => handleOpen(user)} color="primary">
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        </UpdateGuard>
                        <DeleteGuard module={MODULES.USERS}>
                          <Tooltip title="Delete User">
                            <IconButton onClick={() => handleDelete(user.id)} color="error">
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </DeleteGuard>
                      </Box>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {/* Add/Edit User Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {isEdit ? 'Edit User' : 'Add New User'}
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
            <TextField
              margin="dense"
              required
              fullWidth
              label="Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              error={!!fieldErrors.name}
              helperText={fieldErrors.name}
              inputRef={nameRef}
              disabled={submitLoading}
            />
            <TextField
              margin="dense"
              required
              fullWidth
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              error={!!fieldErrors.email}
              helperText={fieldErrors.email}
              inputRef={emailRef}
              disabled={submitLoading}
            />
            <TextField
              margin="dense"
              fullWidth
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              helperText={
                isEdit 
                  ? "Leave blank to keep current password" 
                  : fieldErrors.password || "Password must be at least 8 characters with uppercase, lowercase, and number"
              }
              error={!!fieldErrors.password}
              inputRef={passwordRef}
              disabled={submitLoading}
            />
            <FormControl fullWidth margin="dense" error={!!fieldErrors.role}>
              <InputLabel>Role</InputLabel>
              <Select 
                name="role" 
                value={formData.role} 
                onChange={handleChange} 
                label="Role"
                disabled={submitLoading}
              >
                {roles.map((role) => (
                  <MenuItem key={role.id} value={role.name}>
                    {role.name}
                  </MenuItem>
                ))}
              </Select>
              {fieldErrors.role && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                  {fieldErrors.role}
                </Typography>
              )}
            </FormControl>
            <FormControl fullWidth margin="dense" error={!!fieldErrors.status}>
              <InputLabel>Status</InputLabel>
              <Select 
                name="status" 
                value={formData.status} 
                onChange={handleChange} 
                label="Status"
                disabled={submitLoading}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
              {fieldErrors.status && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                  {fieldErrors.status}
                </Typography>
              )}
            </FormControl>
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={submitLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained" 
            disabled={submitLoading}
            startIcon={submitLoading ? <CircularProgress size={16} /> : null}
          >
            {submitLoading ? 'Saving...' : (isEdit ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Users; 