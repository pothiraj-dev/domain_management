import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Divider,
  Grid,
  Button,
  Switch,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stepper,
  Step,
  StepLabel,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Security as SecurityIcon,
  AdminPanelSettings as AdminIcon,
  Refresh as RefreshIcon,
  QrCode as QrCodeIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import api from '../services/api';

const AdminSettings = () => {
  const { user, permissions } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enable2FADialog, setEnable2FADialog] = useState(false);
  const [disable2FADialog, setDisable2FADialog] = useState(false);
  const [qrCodeDialog, setQrCodeDialog] = useState(false);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [backupCodes, setBackupCodes] = useState([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError(error.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleEnable2FA = async (userId) => {
    try {
      setLoading(true);
      const response = await api.post(`/2fa/setup/${userId}`);
      setQrCodeData(response.data);
      setBackupCodes(response.data.backupCodes || []);
      setSelectedUser(users.find(u => u.id === userId));
      setQrCodeDialog(true);
      setActiveStep(0);
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      setError(error.message || 'Failed to setup 2FA');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async () => {
    try {
      setLoading(true);
      await api.post(`/2fa/verify/${selectedUser.id}`, { code: verificationCode });
      setQrCodeDialog(false);
      setVerificationCode('');
      setActiveStep(0);
      setSelectedUser(null);
      fetchUsers(); // Refresh user list
      setError('');
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      setError(error.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async (userId) => {
    try {
      setLoading(true);
      await api.post(`/2fa/disable/${userId}`, { password: currentPassword });
      setDisable2FADialog(false);
      setCurrentPassword('');
      setSelectedUser(null);
      fetchUsers(); // Refresh user list
      setError('');
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      setError(error.message || 'Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle2FA = (userId, currentStatus) => {
    setSelectedUser(users.find(u => u.id === userId));
    if (currentStatus) {
      setDisable2FADialog(true);
    } else {
      handleEnable2FA(userId);
    }
  };

  const handleNextStep = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBackStep = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'active':
        return <Chip label="Active" color="success" size="small" />;
      case 'inactive':
        return <Chip label="Inactive" color="warning" size="small" />;
      default:
        return <Chip label="Unknown" color="default" size="small" />;
    }
  };

  const get2FAStatusChip = (enabled) => {
    return enabled ? 
      <Chip label="Enabled" color="success" size="small" /> : 
      <Chip label="Disabled" color="warning" size="small" />;
  };

  // Check if user is admin with detailed logging
  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          User information not available. Please log in again.
        </Alert>
      </Container>
    );
  }

  if (user.role !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          <Typography variant="h6" gutterBottom>
            Access Denied
          </Typography>
          <Typography variant="body2">
            This page is only available to administrators. Your current role is: <strong>{user.role}</strong>
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            User ID: {user.id} | Email: {user.email}
          </Typography>
        </Alert>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Loading 2FA settings...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Box display="flex" alignItems="center">
          <AdminIcon sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h4">2FA Settings</Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchUsers}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* User Details Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <SettingsIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Admin Information</Typography>
              </Box>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Name:</strong> {user.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Email:</strong> {user.email}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Role:</strong> <span style={{ color: 'green', fontWeight: 'bold' }}>{user.role}</span>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>User ID:</strong> {user.id}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* System Information */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                System Information
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Total Users:</strong> {users.length}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>2FA Enabled Users:</strong> {users.filter(u => u.two_factor_enabled).length}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Permissions:</strong> {Object.keys(permissions || {}).length} modules accessible
              </Typography>
              
              <Typography variant="body2" color="text.secondary">
                <strong>Last Updated:</strong> {new Date().toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Users List */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                User Management - 2FA Settings
              </Typography>
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>User</strong></TableCell>
                      <TableCell><strong>Email</strong></TableCell>
                      <TableCell><strong>Role</strong></TableCell>
                      <TableCell><strong>Status</strong></TableCell>
                      <TableCell><strong>2FA Status</strong></TableCell>
                      <TableCell><strong>Actions</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((userItem) => (
                      <TableRow key={userItem.id}>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {userItem.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {userItem.email}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={userItem.role} 
                            color={userItem.role === 'admin' ? 'primary' : 'default'} 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>
                          {getStatusChip(userItem.status)}
                        </TableCell>
                        <TableCell>
                          {get2FAStatusChip(userItem.two_factor_enabled)}
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <FormControlLabel
                              control={
                                <Switch
                                  checked={userItem.two_factor_enabled || false}
                                  onChange={() => handleToggle2FA(userItem.id, userItem.two_factor_enabled)}
                                  disabled={loading}
                                  size="small"
                                />
                              }
                              label=""
                            />
                            <Tooltip title={userItem.two_factor_enabled ? "Disable 2FA" : "Enable 2FA"}>
                              <IconButton
                                size="small"
                                onClick={() => handleToggle2FA(userItem.id, userItem.two_factor_enabled)}
                                disabled={loading}
                                color={userItem.two_factor_enabled ? "error" : "primary"}
                              >
                                <QrCodeIcon />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Enable 2FA Dialog */}
      <Dialog open={qrCodeDialog} onClose={() => setQrCodeDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Enable Two-Factor Authentication for {selectedUser?.name}
        </DialogTitle>
        <DialogContent>
          <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
            <Step>
              <StepLabel>Setup</StepLabel>
            </Step>
            <Step>
              <StepLabel>Verify</StepLabel>
            </Step>
          </Stepper>

          {activeStep === 0 && (
            <Box>
              <Typography variant="body1" sx={{ mb: 2 }}>
                To enable 2FA for {selectedUser?.name}, you'll need to:
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                1. Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                2. Enter the 6-digit code from your app to verify setup
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                3. Save your backup codes for account recovery
              </Typography>
            </Box>
          )}

          {activeStep === 1 && qrCodeData && (
            <Box>
              <Typography variant="body1" sx={{ mb: 2 }}>
                Scan this QR code with your authenticator app:
              </Typography>
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <img src={qrCodeData.qrCode} alt="QR Code" style={{ maxWidth: '200px' }} />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                <strong>Manual Entry Code:</strong> {qrCodeData.secret}
              </Typography>
              
              <TextField
                fullWidth
                label="Verification Code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="Enter 6-digit code"
                sx={{ mb: 2 }}
              />

              {backupCodes.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Backup Codes (save these securely):</strong>
                  </Typography>
                  <Paper sx={{ p: 2, backgroundColor: '#f5f5f5' }}>
                    {backupCodes.map((code, index) => (
                      <Typography key={index} variant="body2" fontFamily="monospace">
                        {code}
                      </Typography>
                    ))}
                  </Paper>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQrCodeDialog(false)}>Cancel</Button>
          {activeStep === 0 && (
            <Button onClick={handleNextStep} variant="contained">
              Next
            </Button>
          )}
          {activeStep === 1 && (
            <>
              <Button onClick={handleBackStep}>Back</Button>
              <Button onClick={handleVerify2FA} variant="contained" disabled={!verificationCode}>
                Verify & Enable
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* Disable 2FA Dialog */}
      <Dialog open={disable2FADialog} onClose={() => setDisable2FADialog(false)}>
        <DialogTitle>
          Disable Two-Factor Authentication for {selectedUser?.name}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            To disable 2FA for {selectedUser?.name}, please enter your admin password:
          </Typography>
          <TextField
            fullWidth
            type={showPassword ? 'text' : 'password'}
            label="Admin Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <Button
                  onClick={() => setShowPassword(!showPassword)}
                  size="small"
                >
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </Button>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDisable2FADialog(false)}>Cancel</Button>
          <Button 
            onClick={() => handleDisable2FA(selectedUser?.id)} 
            variant="contained" 
            color="error" 
            disabled={!currentPassword}
          >
            Disable 2FA
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminSettings; 