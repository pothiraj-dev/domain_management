import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton, Snackbar, Alert, Checkbox, FormControlLabel, FormGroup, Divider, Tooltip, CircularProgress, Chip, Grid, Card, CardContent, Accordion, AccordionSummary, AccordionDetails, Switch
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, History as HistoryIcon, Security as SecurityIcon, Refresh as RefreshIcon, ExpandMore as ExpandMoreIcon, Visibility as VisibilityIcon, Add as AddIcon2, Edit as EditIcon2, Delete as DeleteIcon2, FileDownload as ExportIcon, Email as EmailIcon, AdminPanelSettings as ManageIcon, Settings as SettingsIcon, People as PeopleIcon, Business as BusinessIcon, Domain as DomainIcon, Assignment as AssignmentIcon, Timer as TimerIcon, Chat as ChatIcon, Assessment as AssessmentIcon, Dashboard as DashboardIcon } from '@mui/icons-material';
import api from '../services/api';
import { useSelector, useDispatch } from 'react-redux';
import { fetchUserPermissions } from '../store/slices/authSlice';
import { canManage, canUpdate } from '../services/permissions';

function Roles() {
  const { user, permissions } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openRoleDialog, setOpenRoleDialog] = useState(false);
  const [openPermissionsDialog, setOpenPermissionsDialog] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [roleFormData, setRoleFormData] = useState({
    name: '',
    description: '',
    is_active: true,
  });
  const [rolePermissions, setRolePermissions] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTitle, setHistoryTitle] = useState('');
  
  // Module icons mapping
  const moduleIcons = {
    dashboard: <DashboardIcon />,
    organizations: <BusinessIcon />,
    registrars: <BusinessIcon />,
    domains: <DomainIcon />,
    tasks: <AssignmentIcon />,
    users: <PeopleIcon />,
    roles: <PeopleIcon />,
    time_logs: <TimerIcon />,
    activity_logs: <HistoryIcon />,
    chat: <ChatIcon />,
    reports: <AssessmentIcon />,
    settings: <SettingsIcon />,
  };

  // Action icons mapping
  const actionIcons = {
    view: <VisibilityIcon />,
    add: <AddIcon2 />,
    edit: <EditIcon2 />,
    delete: <DeleteIcon2 />,
    export: <ExportIcon />,
    email: <EmailIcon />,
    history: <HistoryIcon />,
    manage: <ManageIcon />,
  };

  useEffect(() => {
    fetchRoles();
    fetchModulesAndActions();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/roles');
      setRoles(response.data);
    } catch (error) {
      console.error('Error fetching roles:', error);
      setError('Failed to fetch roles');
    } finally {
      setLoading(false);
    }
  };

  const fetchModulesAndActions = async () => {
    try {
      const response = await api.get('/roles/modules-actions');
      setModules(response.data.modules);
      setActions(response.data.actions);
    } catch (error) {
      console.error('Error fetching modules and actions:', error);
    }
  };

  const fetchRolePermissions = async (roleId) => {
    try {
      const response = await api.get(`/roles/${roleId}`);
      const roleData = response.data;
      
      // Convert permissions array to object format
      const permissionsObj = {};
      roleData.permissions.forEach(perm => {
        if (!permissionsObj[perm.module]) {
          permissionsObj[perm.module] = {};
        }
        permissionsObj[perm.module][perm.action] = perm.is_enabled;
      });
      
      setRolePermissions(permissionsObj);
      setSelectedRole(roleData);
    } catch (error) {
      console.error('Error fetching role permissions:', error);
      setError('Failed to fetch role permissions');
    }
  };

  const handleOpenRoleDialog = (role = null) => {
    if (role) {
      setEditingRole(role);
      setRoleFormData({
        name: role.name,
        description: role.description,
        is_active: role.is_active,
      });
    } else {
      setEditingRole(null);
      setRoleFormData({
        name: '',
        description: '',
        is_active: true,
      });
    }
    setOpenRoleDialog(true);
  };

  const handleCloseRoleDialog = () => {
    setOpenRoleDialog(false);
    setEditingRole(null);
    setRoleFormData({
      name: '',
      description: '',
      is_active: true,
    });
  };

  const handleOpenPermissionsDialog = async (role) => {
    await fetchRolePermissions(role.id);
    setOpenPermissionsDialog(true);
  };

  const handleClosePermissionsDialog = () => {
    setOpenPermissionsDialog(false);
    setSelectedRole(null);
    setRolePermissions({});
  };

  const handleRoleSubmit = async () => {
    try {
      if (editingRole) {
        await api.put(`/roles/${editingRole.id}`, roleFormData);
      } else {
        await api.post('/roles', roleFormData);
      }
      handleCloseRoleDialog();
      fetchRoles();
    } catch (error) {
      console.error('Error saving role:', error);
      setError('Failed to save role');
    }
  };

  const handleDeleteRole = async (roleId) => {
    if (window.confirm('Are you sure you want to delete this role?')) {
      try {
        await api.delete(`/roles/${roleId}`);
        fetchRoles();
      } catch (error) {
        console.error('Error deleting role:', error);
        setError('Failed to delete role');
      }
    }
  };

  const handlePermissionChange = (module, action, enabled) => {
    setRolePermissions(prev => ({
      ...prev,
      [module]: {
        ...prev[module],
        [action]: enabled,
      },
    }));
  };

  const handlePermissionsSubmit = async () => {
    try {
      // Convert permissions object to array format
      const permissionsArray = [];
      Object.entries(rolePermissions).forEach(([module, actions]) => {
        Object.entries(actions).forEach(([action, enabled]) => {
          permissionsArray.push({
            module,
            action,
            is_enabled: enabled,
          });
        });
      });

      await api.put(`/roles/${selectedRole.id}/permissions`, {
        permissions: permissionsArray,
      });
      
      // Refresh permissions for all users who have this role
      if (user && user.id) {
        dispatch(fetchUserPermissions(user.id));
      }
      
      handleClosePermissionsDialog();
      fetchRoles();
    } catch (error) {
      console.error('Error saving permissions:', error);
      setError('Failed to save permissions');
    }
  };

  const getRoleColor = (isActive) => {
    return isActive ? 'success' : 'error';
  };

  const handleOpenHistory = async (entityId, entityName) => {
    setHistoryOpen(true);
    setLoadingHistory(true);
    setHistoryTitle(`Action History for "${entityName}"`);
    try {
      // TODO: Replace with real API call
      // const response = await api.get(`/roles/${entityId}/history`);
      // setHistoryData(response.data);
      console.log(`Fetching history for role ID: ${entityId}`);
      // Mock data
      setHistoryData([
        { id: 1, action: 'create', user: 'Admin', timestamp: new Date().toISOString(), details: `Role "${entityName}" created` },
      ]);
    } catch (error) {
      console.error('Failed to fetch history', error);
      setHistoryData([]);
    } finally {
      setLoadingHistory(false);
    }
  };
  
  const handleCloseHistory = () => setHistoryOpen(false);

  // Check if user has permission to manage roles
  const hasRoleManagePermission = canManage(permissions, 'roles') || canUpdate(permissions, 'roles');
  
  if (!hasRoleManagePermission) {
    return <Alert severity="error">Access denied. You do not have permission to manage roles.</Alert>;
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box p={3}>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h4" component="h1">
              Roles Management
            </Typography>
            <Box>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => handleOpenRoleDialog()}
                sx={{ mr: 1 }}
              >
                Add Role
              </Button>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={fetchRoles}
              >
                Refresh
              </Button>
            </Box>
          </Box>
        </Grid>

        {error && (
          <Grid item xs={12}>
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          </Grid>
        )}

        <Grid item xs={12}>
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Role Name</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Users</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {role.name}
                        </Typography>
                      </TableCell>
                      <TableCell>{role.description}</TableCell>
                      <TableCell>
                        <Chip
                          label={role.is_active ? 'Active' : 'Inactive'}
                          color={getRoleColor(role.is_active)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${role.user_count} users`}
                          variant="outlined"
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Tooltip title="Manage Permissions">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenPermissionsDialog(role)}
                            color="primary"
                          >
                            <SettingsIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Role">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenRoleDialog(role)}
                            color="primary"
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Role">
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteRole(role.id)}
                            color="error"
                            disabled={role.user_count > 0}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Role Dialog */}
      <Dialog open={openRoleDialog} onClose={handleCloseRoleDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingRole ? 'Edit Role' : 'Add New Role'}
        </DialogTitle>
        <DialogContent>
          <Box pt={1}>
            <TextField
              fullWidth
              label="Role Name"
              value={roleFormData.name}
              onChange={(e) => setRoleFormData({ ...roleFormData, name: e.target.value })}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Description"
              value={roleFormData.description}
              onChange={(e) => setRoleFormData({ ...roleFormData, description: e.target.value })}
              margin="normal"
              multiline
              rows={3}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={roleFormData.is_active}
                  onChange={(e) => setRoleFormData({ ...roleFormData, is_active: e.target.checked })}
                />
              }
              label="Active"
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseRoleDialog}>Cancel</Button>
          <Button onClick={handleRoleSubmit} variant="contained">
            {editingRole ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog 
        open={openPermissionsDialog} 
        onClose={handleClosePermissionsDialog} 
        maxWidth="lg" 
        fullWidth
      >
        <DialogTitle>
          Manage Permissions - {selectedRole?.name}
        </DialogTitle>
        <DialogContent>
          {selectedRole && (
            <Box pt={1}>
              <Grid container spacing={2}>
                {modules.map((module) => (
                  <Grid item xs={12} key={module.name}>
                    <Accordion>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box display="flex" alignItems="center" gap={1}>
                          {moduleIcons[module.name]}
                          <Typography variant="h6">{module.label}</Typography>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Grid container spacing={2}>
                          {actions.map((action) => (
                            <Grid item xs={6} sm={4} md={3} key={action.name}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={rolePermissions[module.name]?.[action.name] || false}
                                    onChange={(e) => handlePermissionChange(module.name, action.name, e.target.checked)}
                                  />
                                }
                                label={
                                  <Box display="flex" alignItems="center" gap={0.5}>
                                    {actionIcons[action.name]}
                                    <Typography variant="body2">{action.label}</Typography>
                                  </Box>
                                }
                              />
                            </Grid>
                          ))}
                        </Grid>
                      </AccordionDetails>
                    </Accordion>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePermissionsDialog}>Cancel</Button>
          <Button onClick={handlePermissionsSubmit} variant="contained">
            Save Permissions
          </Button>
        </DialogActions>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyOpen} onClose={handleCloseHistory} maxWidth="md" fullWidth>
        <DialogTitle>{historyTitle}</DialogTitle>
        <DialogContent>
          {loadingHistory ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Action</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Timestamp</TableCell>
                    <TableCell>Details</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyData.map((entry, index) => (
                    <TableRow key={index}>
                      <TableCell>{entry.action}</TableCell>
                      <TableCell>{entry.user}</TableCell>
                      <TableCell>{new Date(entry.timestamp).toLocaleString()}</TableCell>
                      <TableCell>{entry.details}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseHistory}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Roles; 