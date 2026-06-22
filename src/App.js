import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CircularProgress, Box } from '@mui/material';
import CssBaseline from '@mui/material/CssBaseline';
import { useDispatch, useSelector } from 'react-redux';
import theme from './theme/theme';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Organizations from './pages/Organizations';
import Users from './pages/Users';
import Domains from './pages/Domains';

import Registrars from './pages/Registrars';
import Roles from './pages/Roles';
import ActivityLogs from './pages/ActivityLogs';
import SmtpSettings from './pages/SmtpSettings';
import AdminSettings from './pages/AdminSettings';
import TwoFactorSetupPage from './pages/TwoFactorSetupPage';
import Chat from './pages/Chat';

import { loginSuccess, logout } from './store/slices/authSlice';
import { jwtDecode } from 'jwt-decode';

const App = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        
        // Check if token is expired
        if (decoded.exp * 1000 > Date.now()) {
          const user = JSON.parse(localStorage.getItem('user'));
          if (user) {
            // Restore the session without checking 2FA status
            dispatch(loginSuccess({ token, user }));
          } else {
            // No user data, clear session
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            dispatch(logout());
            navigate('/login', { 
              state: { 
                sessionExpired: true, 
                message: 'Invalid session. Please log in again.' 
              },
              replace: true 
            });
          }
        } else {
          // Token is expired, so clear it and redirect to login
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          dispatch(logout());
          navigate('/login', { 
            state: { 
              sessionExpired: true, 
              message: 'Your session has expired. Please log in again.' 
            },
            replace: true 
          });
        }
      } catch (error) {
        console.error("Invalid token:", error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        dispatch(logout());
        navigate('/login', { 
          state: { 
            sessionExpired: true, 
            message: 'Invalid session. Please log in again.' 
          },
          replace: true 
        });
      }
    }
    // Auth check is complete
    setIsCheckingAuth(false);
  }, [dispatch, navigate]);

  // Handle browser back/forward button when session is expired
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isAuthenticated) {
        // Clear any remaining session data
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    };

    const handlePopState = () => {
      if (!isAuthenticated) {
        navigate('/login', { 
          state: { 
            sessionExpired: true, 
            message: 'Your session has expired. Please log in again.' 
          },
          replace: true 
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isAuthenticated, navigate]);

  if (isCheckingAuth) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/twofactor-setup" element={<TwoFactorSetupPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="organizations" element={<ProtectedRoute><Organizations /></ProtectedRoute>} />
          <Route path="users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
          <Route path="domains" element={<ProtectedRoute><Domains /></ProtectedRoute>} />
          <Route path="registrars" element={<ProtectedRoute><Registrars /></ProtectedRoute>} />
          <Route path="roles" element={<ProtectedRoute><Roles /></ProtectedRoute>} />
          <Route path="activity-logs" element={<ProtectedRoute><ActivityLogs /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute><SmtpSettings /></ProtectedRoute>} />
          <Route path="admin-settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
          <Route path="chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
        </Route>
      </Routes>
    </ThemeProvider>
  );
};

export default App; 