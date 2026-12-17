
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 120000
});

// Generate routes
export async function getRoutes(payload) {
  const response = await api.post('/routes/', payload);
  return response.data;
}

// Update checkpoint weather using forecast slider
export async function getForecast(payload) {
  const response = await api.post('/forecast/', payload);
  return response.data;
}
