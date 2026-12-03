import axios from 'axios';

// Use environment variable VITE_API_URL if provided, else fallback to relative '/api' or localhost
const getBaseURL = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // In development/preview with Vite proxy or direct server
  return '/api';
};

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 20000,
});

// Request Interceptor: Attach JWT Token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('medscan_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response Interceptor: Catch Network Error, 401s, and Normalize Messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data || {};
      
      let serverMsg = data.message || data.msg;

      if (status === 401) {
        localStorage.removeItem('medscan_token');
        localStorage.removeItem('medscan_user');
        
        if (!serverMsg) {
          serverMsg = 'Your session has expired. Please sign in again.';
        }
      }

      if (serverMsg) {
        error.response.data.message = serverMsg;
      }
    } else if (error.request) {
      // Network Error (No response received from backend)
      error.message = 'Unable to connect to backend server. Please verify the server is running.';
    }
    return Promise.reject(error);
  }
);

export default api;
