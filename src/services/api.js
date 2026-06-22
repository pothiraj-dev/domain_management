import axios from 'axios';
// import store from '../store'; // REMOVE THIS LINE
import { logout } from '../store/slices/authSlice';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
  timeout: 10000 // 10 second timeout
});

// Request interceptor to add the token to headers
api.interceptors.request.use(
  (config) => {
    // Use localStorage instead of Redux store to avoid circular dependency
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('API Request with token:', {
        url: config.url,
        method: config.method,
        hasToken: !!token,
        tokenLength: token.length
      });
    } else {
      console.log('API Request without token:', {
        url: config.url,
        method: config.method
      });
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle expired tokens and errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('Response error:', error);
    
    // Handle network errors
    if (!error.response) {
      console.error('Network error - server may be down');
      return Promise.reject({
        message: 'Network error - unable to connect to server. Please check your connection and try again.',
        isNetworkError: true
      });
    }
    
    // Handle authentication errors
    if (error.response.status === 401 || error.response.status === 403) {
      const isLoginRequest = error.config.url && error.config.url.includes('/auth/login');
      const isPermissionsRequest = error.config.url && error.config.url.includes('/permissions');
      const hasToken = localStorage.getItem('token');
      
      console.log('Auth error details:', {
        status: error.response.status,
        url: error.config.url,
        isLoginRequest,
        isPermissionsRequest,
        hasToken
      });
      
      // Only logout and redirect if:
      // 1. It's not a login request (to avoid interfering with login errors)
      // 2. It's not a permissions request (to avoid interfering with permission fetching)
      // 3. User has a token (meaning they were previously authenticated)
      // 4. It's not a 2FA setup request
      const isTwoFactorSetup = error.config.url && error.config.url.includes('/twofactor');
      
      if (!isLoginRequest && !isPermissionsRequest && !isTwoFactorSetup && hasToken) {
        console.log('Session expired, logging out user');
        // Don't immediately redirect - let the component handle it
        // localStorage.removeItem('token');
        // localStorage.removeItem('user');
        // window.location.href = '/login?sessionExpired=true';
      }
    }
    
    // Handle server errors (500)
    if (error.response.status >= 500) {
      console.error('Server error:', error.response.data);
      return Promise.reject({
        message: 'Server error occurred. Please try again later or contact support.',
        originalError: error.response.data,
        isServerError: true
      });
    }
    
    // Handle client errors (400)
    if (error.response.status >= 400 && error.response.status < 500) {
      console.error('Client error:', error.response.data);
      return Promise.reject({
        message: error.response.data.message || 'Request failed. Please check your input and try again.',
        originalError: error.response.data,
        isClientError: true
      });
    }
    
    return Promise.reject(error);
  }
);

export default api; 