import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Paper,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  QrCode as QrCodeIcon,
  Security as SecurityIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  ContentCopy as CopyIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../store/slices/authSlice';
import api from '../services/api';

const TwoFactorSetup = ({ onSetupComplete }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  
  const [setupData, setSetupData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState([]);
  const [isProvisional, setIsProvisional] = useState(false);

  // Check if this is a provisional setup (first time login)
  useEffect(() => {
    const provisionalToken = localStorage.getItem('provisionalToken');
    if (provisionalToken && location.state?.isProvisional) {
      setIsProvisional(true);
      // Auto-start setup for provisional users
      handleSetupTwoFactor();
    }
  }, [location.state]);

  const handleSetupTwoFactor = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Use provisional token if available
      const provisionalToken = localStorage.getItem('provisionalToken');
      const headers = {};
      
      if (provisionalToken) {
        headers.Authorization = `Bearer ${provisionalToken}`;
      }

      const response = await api.post('/2fa/setup', {}, { headers });
      setSetupData(response.data);
      setSuccess('2FA setup initiated. Please scan the QR code with Google Authenticator.');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to setup 2FA');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndEnable = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter the verification code');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Use provisional token if available
      const provisionalToken = localStorage.getItem('provisionalToken');
      const headers = {};
      
      if (provisionalToken) {
        headers.Authorization = `Bearer ${provisionalToken}`;
      }

      const response = await api.post('/2fa/verify', {
        token: verificationCode.trim()
      }, { headers });

      setSuccess('2FA enabled successfully!');
      setSetupData(null);
      setVerificationCode('');
      
      // If this was a provisional setup, handle the session
      if (isProvisional && response.data.token) {
        // Clear provisional token
        localStorage.removeItem('provisionalToken');
        
        // Store the proper session token
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('refreshToken', response.data.refreshToken);
        
        // Update Redux state
        dispatch(loginSuccess(response.data));
        
        // Redirect to dashboard
        setTimeout(() => {
          navigate('/');
        }, 2000);
      } else if (onSetupComplete) {
        onSetupComplete();
      }

      // Auto-hide success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyBackupCode = (code, index) => {
    navigator.clipboard.writeText(code);
    setCopiedCodes(prev => [...prev, index]);
    setTimeout(() => {
      setCopiedCodes(prev => prev.filter(i => i !== index));
    }, 2000);
  };

  const copyAllBackupCodes = () => {
    if (setupData?.backupCodes) {
      const codesText = setupData.backupCodes.join('\n');
      navigator.clipboard.writeText(codesText);
      setCopiedCodes(setupData.backupCodes.map((_, index) => index));
      setTimeout(() => setCopiedCodes([]), 2000);
    }
  };

  return (
    <Card sx={{ maxWidth: 600, mx: 'auto', mt: 2 }}>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <SecurityIcon sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6">
            {isProvisional ? 'First-Time 2FA Setup' : 'Two-Factor Authentication Setup'}
          </Typography>
        </Box>

        {isProvisional && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Welcome! You need to set up two-factor authentication to access your account.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        {!setupData ? (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enable two-factor authentication to add an extra layer of security to your account. 
              You'll need to scan a QR code with Google Authenticator or a similar app.
            </Typography>
            
            <Button
              variant="contained"
              onClick={handleSetupTwoFactor}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <SecurityIcon />}
            >
              {loading ? 'Setting up...' : 'Enable 2FA'}
            </Button>
          </Box>
        ) : (
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Step 1: Scan QR Code
            </Typography>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Open Google Authenticator or any authenticator app and scan this QR code:
            </Typography>

            <Box display="flex" justifyContent="center" mb={3}>
              <Paper elevation={3} sx={{ p: 2, textAlign: 'center' }}>
                <img 
                  src={setupData.qrCodeUrl} 
                  alt="QR Code for 2FA" 
                  style={{ maxWidth: 200, height: 'auto' }}
                />
                <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                  QR Code for Google Authenticator
                </Typography>
              </Paper>
            </Box>

            <Typography variant="h6" sx={{ mb: 2 }}>
              Step 2: Enter Verification Code
            </Typography>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter the 6-digit code from your authenticator app to verify and enable 2FA:
            </Typography>

            <TextField
              fullWidth
              label="Verification Code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="Enter 6-digit code"
              inputProps={{ maxLength: 6 }}
              sx={{ mb: 2 }}
            />

            <Button
              variant="contained"
              onClick={handleVerifyAndEnable}
              disabled={loading || !verificationCode.trim()}
              startIcon={loading ? <CircularProgress size={20} /> : <CheckCircleIcon />}
              sx={{ mb: 2 }}
            >
              {loading ? 'Verifying...' : 'Verify & Enable 2FA'}
            </Button>

            <Typography variant="h6" sx={{ mb: 2, mt: 3 }}>
              Step 3: Backup Codes (Important!)
            </Typography>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Save these backup codes in a secure location. You can use them to access your account 
              if you lose your authenticator device:
            </Typography>

            <Box sx={{ mb: 2 }}>
              <Button
                variant="outlined"
                onClick={() => setShowBackupCodes(!showBackupCodes)}
                startIcon={showBackupCodes ? <VisibilityOffIcon /> : <VisibilityIcon />}
                sx={{ mr: 1 }}
              >
                {showBackupCodes ? 'Hide' : 'Show'} Backup Codes
              </Button>
              
              {showBackupCodes && (
                <Button
                  variant="outlined"
                  onClick={copyAllBackupCodes}
                  startIcon={<CopyIcon />}
                >
                  Copy All
                </Button>
              )}
            </Box>

            {showBackupCodes && (
              <Grid container spacing={1} sx={{ mb: 2 }}>
                {setupData.backupCodes.map((code, index) => (
                  <Grid item xs={6} sm={4} key={index}>
                    <Paper 
                      elevation={1} 
                      sx={{ 
                        p: 1, 
                        textAlign: 'center',
                        backgroundColor: copiedCodes.includes(index) ? 'success.light' : 'background.paper'
                      }}
                    >
                      <Typography variant="body2" fontFamily="monospace">
                        {code}
                      </Typography>
                      <Tooltip title="Copy code">
                        <IconButton 
                          size="small" 
                          onClick={() => handleCopyBackupCode(code, index)}
                          sx={{ mt: 0.5 }}
                        >
                          {copiedCodes.includes(index) ? <CheckCircleIcon color="success" /> : <CopyIcon />}
                        </IconButton>
                      </Tooltip>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default TwoFactorSetup; 