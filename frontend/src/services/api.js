import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Determines whether a failed HTTP response represents an invalid/expired JWT session
 * that should clear local authentication state.
 */
export const shouldClearSessionOnError = (error) => {
  const status = error?.response?.status;
  if (status !== 401) return false;

  const url = error?.config?.url || '';
  const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
  if (isAuthAttempt) return false;

  const code = error?.response?.data?.code;
  if (code === 'INVALID_CURRENT_PASSWORD') return false;

  return true;
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('devtrack_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (shouldClearSessionOnError(error)) {
      localStorage.removeItem('devtrack_token');
      localStorage.removeItem('devtrack_user');
      window.dispatchEvent(new CustomEvent('devtrack:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export default api;
