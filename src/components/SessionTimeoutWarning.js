import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  LinearProgress,
} from '@mui/material';
import { Warning as WarningIcon } from '@mui/icons-material';
import { useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { useNavigate } from 'react-router-dom';

const SessionTimeoutWarning = ({ 
  isAuthenticated, 
  timeout = 3600000, // 1 hour
  warningTime = 300000 // 5 minutes before expiry
}) => {
  const [showWarning, setShowWarning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(warningTime);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let warningTimer;
    let countdownTimer;

    if (isAuthenticated) {
      // Set warning timer (5 minutes before session expires)
      warningTimer = setTimeout(() => {
        setShowWarning(true);
        setTimeLeft(warningTime);
      }, timeout - warningTime);

      // Cleanup function
      return () => {
        if (warningTimer) clearTimeout(warningTimer);
        if (countdownTimer) clearInterval(countdownTimer);
      };
    }
  }, [isAuthenticated, timeout, warningTime]);

  useEffect(() => {
    let countdownTimer;

    if (showWarning) {
      // Start countdown when warning is shown
      countdownTimer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1000) {
            // Session expired, logout
            handleLogout();
            return 0;
          }
          return prev - 1000;
        });
      }, 1000);

      return () => {
        if (countdownTimer) clearInterval(countdownTimer);
      };
    }
  }, [showWarning]);

  const handleExtendSession = () => {
    setShowWarning(false);
    setTimeLeft(warningTime);
    // Reset the warning timer
    setTimeout(() => {
      setShowWarning(true);
      setTimeLeft(warningTime);
    }, timeout - warningTime);
  };

  const handleLogout = () => {
    setShowWarning(false);
    dispatch(logout());
    navigate('/login', {
      state: {
        sessionExpired: true,
        message: 'Your session has expired. Please log in again.'
      },
      replace: true
    });
  };

  const formatTime = (ms) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progressValue = ((warningTime - timeLeft) / warningTime) * 100;

  return (
    <Dialog
      open={showWarning}
      onClose={handleExtendSession}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
        }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 2,
        color: '#d97706',
        pb: 1
      }}>
        <WarningIcon sx={{ fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Session Timeout Warning
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" sx={{ mb: 2, color: '#374151' }}>
            Your session will expire in:
          </Typography>
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 700, 
              color: timeLeft < 60000 ? '#dc2626' : '#d97706',
              textAlign: 'center',
              mb: 2
            }}
          >
            {formatTime(timeLeft)}
          </Typography>
          <LinearProgress 
            variant="determinate" 
            value={progressValue}
            sx={{
              height: 8,
              borderRadius: 4,
              backgroundColor: '#f3f4f6',
              '& .MuiLinearProgress-bar': {
                backgroundColor: timeLeft < 60000 ? '#dc2626' : '#d97706',
                borderRadius: 4,
              }
            }}
          />
        </Box>

        <Typography variant="body2" sx={{ color: '#6b7280', lineHeight: 1.6 }}>
          To continue using the application, click "Extend Session" below. 
          Otherwise, you will be automatically logged out when the timer expires.
        </Typography>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button 
          onClick={handleLogout}
          variant="outlined"
          color="error"
          sx={{ 
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600
          }}
        >
          Logout Now
        </Button>
        <Button 
          onClick={handleExtendSession}
          variant="contained"
          sx={{ 
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600,
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
            }
          }}
        >
          Extend Session
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SessionTimeoutWarning; 