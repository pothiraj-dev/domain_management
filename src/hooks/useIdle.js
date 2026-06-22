import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';

const useIdle = ({
  isAuthenticated,
  timeout = 3600000, // 1 hour (3600000ms)
  onIdle = () => {},
}) => {
  const timer = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { 
      state: { 
        sessionExpired: true, 
        message: 'Your session has expired due to inactivity. Please log in again.' 
      },
      replace: true // Replace current history entry to prevent back button issues
    });
    onIdle();
  };

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll', 'click'];

    const resetTimer = () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(handleLogout, timeout);
    };

    const handleActivity = () => {
      resetTimer();
    };

    const removeListeners = () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };

    if (isAuthenticated) {
      resetTimer();
      events.forEach(event => {
        window.addEventListener(event, handleActivity);
      });
    } else {
      removeListeners();
    }

    return removeListeners;

  }, [isAuthenticated, timeout, dispatch, navigate, onIdle]);
};

export default useIdle; 