import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export const healthCheck = () => api.get('/health');
export const predictReadmission = (data) => api.post('/predict', data);
export const getAnalytics = () => api.get('/analytics');
export const getModelInfo = () => api.get('/model-info');

export default api;
