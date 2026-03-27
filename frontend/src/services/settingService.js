/**
 * Setting Service
 * Handles user settings retrieval and updates.
 */

import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


export const getUserSettings = () => api.get('/settings/')

export const updateUserSettings = (payload) => api.patch('/settings/', payload)