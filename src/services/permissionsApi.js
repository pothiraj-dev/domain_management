import api from './api';

// Get user permissions from the backend
export const getUserPermissions = async (userId) => {
  try {
    console.log('Fetching permissions for user:', userId);
    console.log('Current token in localStorage:', localStorage.getItem('token') ? 'Present' : 'Missing');
    
    // Get permissions directly from the backend
    const response = await api.get(`/users/${userId}/permissions`);
    console.log('Permissions response:', response.data);
    
    return response.data;
  } catch (error) {
    console.error('Failed to fetch user permissions:', error);
    console.error('Error details:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    
    // If it's a network error or server is down, return null to use default permissions
    if (error.isNetworkError || error.isServerError) {
      console.log('Using default permissions due to server/network error');
      return null;
    }
    
    // For other errors, still return null to use default permissions
    console.log('Using default permissions due to API error');
    return null;
  }
};

// Refresh user permissions (for when role permissions are updated)
export const refreshUserPermissions = async (userId) => {
  try {
    const response = await api.get(`/users/${userId}/permissions`);
    return response.data;
  } catch (error) {
    console.error('Failed to refresh user permissions:', error);
    return null;
  }
}; 