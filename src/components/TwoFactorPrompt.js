import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import api from '../services/api';

const TwoFactorPrompt = ({ 
  userId, 
  onVerificationSuccess, 
  onCancel
}) => {
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!twoFactorCode.trim()) {
      setError('Please enter the 6-digit code from your authenticator app');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Get stored credentials
      const storedCredentials = localStorage.getItem('tempCredentials');
      if (!storedCredentials) {
        setError('Login session expired. Please login again.');
        return;
      }

      const { email, password } = JSON.parse(storedCredentials);

      const response = await api.post('/auth/login', {
        email: email,
        password: password,
        twoFactorCode: twoFactorCode.trim()
      });

      // Clear stored credentials
      localStorage.removeItem('tempCredentials');

      if (response.data.token) {
        onVerificationSuccess(response.data);
      } else {
        setError('Invalid verification code');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card sx={{ maxWidth: 400, mx: 'auto', mt: 4 }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="center" mb={3}>
          <SecurityIcon sx={{ mr: 1, color: 'primary.main', fontSize: 32 }} />
          <Typography variant="h5">Two-Factor Authentication</Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, textAlign: 'center' }}>
          Enter the 6-digit code from your authenticator app to continue.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="2FA Code"
            value={twoFactorCode}
            onChange={(e) => setTwoFactorCode(e.target.value)}
            placeholder="Enter 6-digit code"
            inputProps={{ maxLength: 6 }}
            sx={{ mb: 2 }}
            autoFocus
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <CheckCircleIcon />}
            sx={{ mb: 2 }}
          >
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </Button>
        </form>

        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Button
            variant="text"
            onClick={onCancel}
            disabled={loading}
            startIcon={<RefreshIcon />}
          >
            Back to Login
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default TwoFactorPrompt; 