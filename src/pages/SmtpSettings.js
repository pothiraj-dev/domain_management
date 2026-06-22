import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  Snackbar,
  CircularProgress,
  Paper
} from '@mui/material';
import { Save as SaveIcon, Send as SendIcon } from '@mui/icons-material';
import api from '../services/api';

const SmtpSettings = () => {
  const [formData, setFormData] = useState({
    smtp_server: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    from_email: '',
    to_email: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Load existing SMTP settings on component mount
  useEffect(() => {
    loadSmtpSettings();
  }, []);

  const loadSmtpSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/smtp-settings');
      const settings = response.data;
      
      setFormData({
        smtp_server: settings.smtp_server || 'smtp.gmail.com',
        smtp_port: settings.smtp_port || 587,
        smtp_username: settings.smtp_username || '',
        smtp_password: settings.smtp_password || '', // Now includes password from database
        from_email: settings.from_email || '',
        to_email: settings.to_email || ''
      });
    } catch (error) {
      console.error('Failed to load SMTP settings:', error);
      // Set default values if loading fails
      setFormData({
        smtp_server: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_username: '',
        smtp_password: '',
        from_email: '',
        to_email: ''
      });
      setSnackbar({
        open: true,
        message: 'Using default SMTP settings. Please configure your settings.',
        severity: 'info'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Validate required fields
      const requiredFields = ['smtp_server', 'smtp_port', 'smtp_username', 'smtp_password', 'from_email', 'to_email'];
      const missingFields = requiredFields.filter(field => !formData[field]);
      
      if (missingFields.length > 0) {
        setSnackbar({
          open: true,
          message: `Please fill in all required fields: ${missingFields.join(', ')}`,
          severity: 'error'
        });
        return;
      }

      // Validate port number
      const port = parseInt(formData.smtp_port);
      if (isNaN(port) || port < 1 || port > 65535) {
        setSnackbar({
          open: true,
          message: 'Invalid port number. Please enter a number between 1 and 65535.',
          severity: 'error'
        });
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.from_email) || !emailRegex.test(formData.to_email)) {
        setSnackbar({
          open: true,
          message: 'Please enter valid email addresses.',
          severity: 'error'
        });
        return;
      }

      // Use production endpoint
      const response = await api.post('/smtp-settings', {
        ...formData,
        smtp_port: port
      });

      setSnackbar({
        open: true,
        message: response.data.message || 'SMTP settings saved successfully!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Failed to save SMTP settings:', error);
      const errorMessage = error.response?.data?.message || 'Failed to save SMTP settings';
      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    try {
      setTesting(true);
      
      // Validate required fields
      const requiredFields = ['smtp_server', 'smtp_port', 'smtp_username', 'smtp_password', 'from_email', 'to_email'];
      const missingFields = requiredFields.filter(field => !formData[field]);
      
      if (missingFields.length > 0) {
        setSnackbar({
          open: true,
          message: `Please fill in all required fields before testing: ${missingFields.join(', ')}`,
          severity: 'error'
        });
        return;
      }

      const response = await api.post('/smtp-settings/test', {
        ...formData,
        smtp_port: parseInt(formData.smtp_port)
      });

      setSnackbar({
        open: true,
        message: response.data.message || 'Test email sent successfully!',
        severity: 'success'
      });
    } catch (error) {
      console.error('SMTP test failed:', error);
      const errorMessage = error.response?.data?.message || 'SMTP test failed';
      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  if (loading && !formData.smtp_server) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        SMTP Settings
      </Typography>
      
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Configure your SMTP server settings for sending email notifications about domain expirations.
      </Typography>

      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          SMTP Server Settings
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="SMTP Server"
              value={formData.smtp_server}
              onChange={handleInputChange('smtp_server')}
              placeholder="e.g., smtp.gmail.com"
              required
              helperText="Enter your SMTP server hostname"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="SMTP Port"
              type="number"
              value={formData.smtp_port}
              onChange={handleInputChange('smtp_port')}
              placeholder="587"
              required
              helperText="Common ports: 587 (TLS), 465 (SSL), 25 (unencrypted)"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Username"
              value={formData.smtp_username}
              onChange={handleInputChange('smtp_username')}
              placeholder="your-email@gmail.com"
              required
              helperText="Your email address or username"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Password"
              type="password"
              value={formData.smtp_password}
              onChange={handleInputChange('smtp_password')}
              placeholder="Your password or app password"
              required
              helperText="For Gmail, use an App Password"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="From Email"
              type="email"
              value={formData.from_email}
              onChange={handleInputChange('from_email')}
              placeholder="noreply@yourdomain.com"
              required
              helperText="Email address that will appear as sender"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="To Email"
              type="email"
              value={formData.to_email}
              onChange={handleInputChange('to_email')}
              placeholder="admin@yourdomain.com"
              required
              helperText="Email address to receive notifications"
            />
          </Grid>
        </Grid>
      </Paper>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={loading}
          sx={{ minWidth: 120 }}
        >
          {loading ? <CircularProgress size={20} /> : 'Save Settings'}
        </Button>
        
        <Button
          variant="outlined"
          color="secondary"
          startIcon={<SendIcon />}
          onClick={handleTest}
          disabled={testing}
          sx={{ minWidth: 120 }}
        >
          {testing ? <CircularProgress size={20} /> : 'Test Connection'}
        </Button>
      </Box>

      <Alert severity="info" sx={{ mt: 3 }}>
        <Typography variant="body2">
          <strong>Note:</strong> For Gmail, you'll need to use an App Password instead of your regular password. 
          Enable 2-factor authentication and generate an App Password in your Google Account settings.
        </Typography>
      </Alert>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default SmtpSettings; 