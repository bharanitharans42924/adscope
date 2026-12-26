import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 25000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adscope_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred.';

    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      const hasToken = Boolean(localStorage.getItem('adscope_token'));
      if (hasToken) {
        localStorage.removeItem('adscope_token');
        window.dispatchEvent(new CustomEvent('adscope:unauthorized'));
      }
    }

    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.details = error.response?.data?.errors;
    return Promise.reject(normalized);
  }
);

export default api;
