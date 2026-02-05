import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-handle expired/invalid tokens
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      try { localStorage.removeItem('token'); } catch {}
      // Redirect to login preserving intended path
      const current = window.location.pathname + window.location.search;
      const to = current && current !== '/login' ? `/login?next=${encodeURIComponent(current)}` : '/login';
      window.location.replace(to);
    }
    return Promise.reject(error);
  }
);

export default api;
