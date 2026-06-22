import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Security as SecurityIcon,
} from '@mui/icons-material';
import TwoFactorSetup from '../components/TwoFactorSetup';

const TwoFactorSetupPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get user info from location state (passed from login)
  const userInfo = location.state?.userInfo;

  useEffect(() => {
    // If no user info, redirect to login
    if (!userInfo) {
      navigate('/login', { 
        state: { 
          message: 'Please log in to set up two-factor authentication.' 
        } 
      });
    }
  }, [userInfo, navigate]);

  const handleSetupComplete = () => {
    // Redirect to dashboard after successful 2FA setup
    navigate('/', { 
      state: { 
        message: 'Two-factor authentication has been set up successfully. You can now log in.' 
      } 
    });
  };

  if (!userInfo) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: '#f0f2f5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
      }}
    >
      <Container maxWidth="md">
        <Box textAlign="center" mb={4}>
          <SecurityIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" component="h1" gutterBottom>
            Set Up Two-Factor Authentication
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Welcome, {userInfo.name}! To access the system, you must set up two-factor authentication.
          </Typography>
          
          <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
            <Typography variant="body2">
              <strong>Step 1:</strong> Install Google Authenticator or any authenticator app on your phone.<br/>
              <strong>Step 2:</strong> Scan the QR code below with your app.<br/>
              <strong>Step 3:</strong> Enter the 6-digit code from your app to verify and enable 2FA.
            </Typography>
          </Alert>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <TwoFactorSetup onSetupComplete={handleSetupComplete} />
      </Container>
    </Box>
  );
};

export default TwoFactorSetupPage; 