import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Grid,
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  MenuItem,
  FormControl,
  Select,
  IconButton,
  InputAdornment,
  Link,
} from '@mui/material';
import {
  Public as PublicIcon,
  Visibility,
  VisibilityOff,
  AccessTime as TimerIcon,
  Login as LoginIcon,
} from '@mui/icons-material';
import { loginStart, loginSuccess, loginFailure, fetchUserPermissions } from '../store/slices/authSlice';
import TwoFactorPrompt from '../components/TwoFactorPrompt';
import api from '../services/api';

const CAPTCHA_REFRESH_TIME = 60;

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);
  const [sessionMessage, setSessionMessage] = useState('');
  
  const [captcha, setCaptcha] = useState('');
  const [countdown, setCountdown] = useState(CAPTCHA_REFRESH_TIME);
  const [showPassword, setShowPassword] = useState(false);
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);
  
  // 2FA state
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [twoFactorUserId, setTwoFactorUserId] = useState(null);

  const resetCaptchaAndTimer = useCallback(() => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let newCaptcha = '';
    for (let i = 0; i < 6; i++) {
      newCaptcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptcha(newCaptcha);
    setCountdown(CAPTCHA_REFRESH_TIME);
  }, []);

  useEffect(() => {
    const timerId = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (countdown === 0) {
      resetCaptchaAndTimer();
    }
  }, [countdown, resetCaptchaAndTimer]);

  useEffect(() => {
    // From idle timeout via navigate state
    if (location.state?.sessionExpired) {
      setSessionMessage(location.state.message || 'Your session has expired. Please log in again.');
      // Clear state
      navigate('.', { state: {}, replace: true });
    }
    // From token expiration via query param
    else if (searchParams.get('sessionExpired')) {
      setSessionMessage('Your session has expired. Please log in again.');
      // Clear query param
      navigate('.', { replace: true });
    }
  }, [location, searchParams, navigate]);

  useEffect(() => {
    resetCaptchaAndTimer();
  }, [resetCaptchaAndTimer]);

  const validationSchema = Yup.object({
    username: Yup.string().required('Username is required'),
    password: Yup.string().required('Password is required'),
    captchaInput: Yup.string()
      .test('captcha-match', 'CAPTCHA does not match', function(value) {
        return value === captcha;
      })
      .required('CAPTCHA is required'),
  });

  const formik = useFormik({
    initialValues: {
      username: '',
      password: '',
      captchaInput: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      dispatch(loginStart());
      try {
        const response = await api.post('/auth/login', {
          email: values.username, // Assuming username is email
          password: values.password,
        });
        
        // Check if 2FA setup is required
        if (response.data.requiresTwoFactorSetup) {
          // Store provisional token for 2FA setup
          localStorage.setItem('provisionalToken', response.data.provisionalToken);
          
          // Redirect to 2FA setup page with user info
          navigate('/twofactor-setup', { 
            state: { 
              userInfo: response.data.user,
              isProvisional: true
            } 
          });
          return;
        }

        // Check if 2FA code is required (subsequent logins)
        if (response.data.requiresTwoFactor) {
          setRequiresTwoFactor(true);
          setTwoFactorUserId(response.data.userId);
          // Store credentials for 2FA verification
          localStorage.setItem('tempCredentials', JSON.stringify({
            email: values.username,
            password: values.password
          }));
          dispatch(loginFailure(''));
          return;
        }
        
        // Show success message briefly before redirecting
        setShowLoginSuccess(true);
        dispatch(loginSuccess(response.data));
        
        // Fetch user permissions from backend
        if (response.data.user && response.data.user.id) {
          dispatch(fetchUserPermissions(response.data.user.id));
        }
        
        // Redirect after a brief delay to show success message
        setTimeout(() => {
          navigate('/');
        }, 1000);
      } catch (err) {
        let errorMessage = 'Login failed. Please try again.';
        
        // Handle different types of errors
        if (err.response) {
          const status = err.response.status;
          const data = err.response.data;
          
          switch (status) {
            case 401:
              if (data.message === 'Invalid email or password') {
                errorMessage = 'Invalid username or password. Please check your credentials and try again.';
              } else if (data.message === 'Account is inactive') {
                errorMessage = 'Your account is inactive. Please contact your administrator.';
              } else if (data.message === 'Invalid 2FA code') {
                errorMessage = 'Invalid 2FA code. Please enter the correct code from your authenticator app.';
              } else {
                errorMessage = data.message || 'Authentication failed. Please check your credentials.';
              }
              break;
            case 429:
              errorMessage = 'Too many login attempts. Please wait a few minutes before trying again.';
              break;
            case 500:
              errorMessage = 'Server error. Please try again later or contact support.';
              break;
            default:
              errorMessage = data.message || 'Login failed. Please try again.';
          }
        } else if (err.request) {
          // Network error
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else {
          // Other errors
          errorMessage = err.message || 'An unexpected error occurred. Please try again.';
        }
        
        dispatch(loginFailure(errorMessage));
        resetCaptchaAndTimer();
        formik.setFieldValue('captchaInput', '');
      }
    },
  });

  // Handle 2FA verification success
  const handleTwoFactorSuccess = async (data) => {
    console.log('2FA Success - Data:', data);
    setShowLoginSuccess(true);
    dispatch(loginSuccess(data));
    
    // Wait a bit for the token to be properly stored
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Fetch user permissions from backend
    if (data.user && data.user.id) {
      console.log('Fetching permissions for user:', data.user.id);
      try {
        await dispatch(fetchUserPermissions(data.user.id)).unwrap();
        console.log('Permissions fetched successfully');
      } catch (error) {
        console.error('Failed to fetch permissions:', error);
        // Don't fail the login if permissions fail - use default permissions
        console.log('Using default permissions due to fetch failure');
      }
    }
    
    // Redirect after a brief delay to show success message
    setTimeout(() => {
      console.log('Redirecting to dashboard...');
      navigate('/');
    }, 1000);
  };

  // Handle 2FA cancellation
  const handleTwoFactorCancel = () => {
    setRequiresTwoFactor(false);
    setTwoFactorUserId(null);
    // Clear stored credentials
    localStorage.removeItem('tempCredentials');
    resetCaptchaAndTimer();
    formik.setFieldValue('captchaInput', '');
  };

  // Handle CAPTCHA refresh - only clear CAPTCHA input, preserve username and password
  useEffect(() => {
    if (captcha) {
      formik.setFieldValue('captchaInput', '');
    }
  }, [captcha]);

  // Clear error when user starts typing
  const handleFieldChange = (fieldName, value) => {
    formik.setFieldValue(fieldName, value);
    // Clear error message when user starts typing
    if (error) {
      dispatch(loginFailure(''));
    }
  };

  // If 2FA is required, show the 2FA prompt
  if (requiresTwoFactor) {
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
        <TwoFactorPrompt
          userId={twoFactorUserId}
          onVerificationSuccess={handleTwoFactorSuccess}
          onCancel={handleTwoFactorCancel}
        />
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
        <Paper
        elevation={12}
        sx={{
          maxWidth: '960px',
          width: '100%',
          borderRadius: '24px',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: { md: '1fr 1.2fr' },
        }}
      >
        <Box 
          sx={{
            p: { xs: 4, sm: 6 },
            color: 'white',
            background: 'linear-gradient(160deg, rgba(79, 70, 229, 0.9) 0%, rgba(124, 58, 237, 0.9) 100%), url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.1\'%3E%3Ccircle cx=\'30\' cy=\'30\' r=\'4\'/%3E%3Cpath d=\'M30 10c11.046 0 20 8.954 20 20s-8.954 20-20 20-20-8.954-20-20 8.954-20 20-20zm0 2c-9.941 0-18 8.059-18 18s8.059 18 18 18 18-8.059 18-18-8.059-18-18-18z\'/%3E%3Cpath d=\'M30 15c8.284 0 15 6.716 15 15s-6.716 15-15 15-15-6.716-15-15 6.716-15 15-15zm0 2c-7.18 0-13 5.82-13 13s5.82 13 13 13 13-5.82 13-13-5.82-13-13-13z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
            backgroundSize: 'cover, 60px 60px',
            backgroundPosition: 'center, center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
            '&::before, &::after': {
              content: '""',
              position: 'absolute',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.1)',
              filter: 'blur(30px)',
            },
            '&::before': {
              width: 200,
              height: 200,
              bottom: -100,
              right: -100,
            },
            '&::after': {
              width: 150,
              height: 150,
              top: -80,
              left: -80,
            }
          }}
        >
          <Box 
            sx={{
              width: 64,
              height: 64,
              backgroundColor: 'white',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 3,
          }}
        >
            <PublicIcon sx={{ fontSize: 32, color: 'primary.main' }} />
          </Box>
          <Typography component="h1" variant="h4" sx={{ fontWeight: 700, mb: 1, color: 'white' }}>
            Management Portal
          </Typography>
          <Typography>
            Sign in to access your dashboard and manage your account
          </Typography>
        </Box>

        <Box sx={{ p: { xs: 3, sm: 6 } }}>
          <form onSubmit={formik.handleSubmit}>
            {sessionMessage && (
              <Alert 
                severity="warning" 
                sx={{ 
                  mb: 2,
                  '& .MuiAlert-message': {
                    fontWeight: 500
                  }
                }}
                onClose={() => setSessionMessage('')}
              >
                {sessionMessage}
              </Alert>
            )}
            {showLoginSuccess && (
              <Alert 
                severity="success" 
                sx={{ 
                  mb: 2,
                  '& .MuiAlert-message': {
                    fontWeight: 500
                  }
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Login Successful
                </Typography>
                <Typography variant="body2">
                  Redirecting to dashboard...
                </Typography>
              </Alert>
            )}
            {error && (
              <Alert 
                severity="error" 
                sx={{ 
                  mb: 2,
                  '& .MuiAlert-message': {
                    fontWeight: 500
                  }
                }}
                onClose={() => dispatch(loginFailure(''))}
              >
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                  Login Failed
                </Typography>
                <Typography variant="body2">
                  {error}
                </Typography>
              </Alert>
            )}
            <Grid container spacing={2}>
              <Grid item xs={12}>
                 <Typography variant="body2" component="label" htmlFor="username" sx={{ fontWeight: 500, mb: 0.5, display: 'block' }}>Username</Typography>
            <TextField
              fullWidth
                  id="username"
                  name="username"
                  placeholder="Enter username"
                  value={formik.values.username}
              onChange={(e) => {
                handleFieldChange('username', e.target.value);
              }}
                  error={formik.touched.username && Boolean(formik.errors.username)}
                  helperText={formik.touched.username && formik.errors.username}
                  disabled={loading}
            />
              </Grid>
              <Grid item xs={12}>
                 <Typography variant="body2" component="label" htmlFor="password" sx={{ fontWeight: 500, mb: 0.5, display: 'block' }}>Password</Typography>
            <TextField
              fullWidth
                  id="password"
              name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
              value={formik.values.password}
              onChange={(e) => {
                handleFieldChange('password', e.target.value);
              }}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={formik.touched.password && formik.errors.password}
                  disabled={loading}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton 
                          onClick={() => setShowPassword(!showPassword)} 
                          edge="end"
                          disabled={loading}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2" component="label" sx={{ fontWeight: 500, mb: 0.5, display: 'block' }}>Enter CAPTCHA</Typography>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <Typography sx={{
                    px: 2, py: 1.5, backgroundColor: 'grey.200', borderRadius: 1,
                    fontFamily: 'monospace', fontSize: '1.2rem', letterSpacing: '0.3em',
                    fontWeight: 700, userSelect: 'none',
                  }}>
                    {captcha}
                  </Typography>
                  <TextField
                    id="captcha"
                    name="captchaInput"
                    placeholder="Enter CAPTCHA"
                    value={formik.values.captchaInput}
                    onChange={(e) => {
                      handleFieldChange('captchaInput', e.target.value);
                    }}
                    error={formik.touched.captchaInput && Boolean(formik.errors.captchaInput)}
                    helperText={formik.touched.captchaInput && formik.errors.captchaInput}
                    disabled={loading}
                  />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', mt: 1 }}>
                  <TimerIcon fontSize="small"/>
                  <Typography variant="body2">{countdown}</Typography>
                </Box>
              </Grid>
            </Grid>
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              sx={{ mt: 3, background: 'linear-gradient(160deg, #4f46e5 0%, #7c3aed 100%)' }}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <LoginIcon />}
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>

            <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 3 }}>
              For authorized personnel only.
            </Typography>
          </form>
          </Box>
        </Paper>
      </Box>
  );
}

export default Login; 