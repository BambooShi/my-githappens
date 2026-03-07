/**
 * Patient Service
 * Handles patient profile search and retrieval.
 */

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Search for patients by name or medical record number
 * @param {string} searchTerm - Search query (name or MRN)
 * @returns {Promise} List of matching patients
 */
export const searchPatients = (searchTerm) => {
  return api.get('/patients/', {
    params: { search: searchTerm }
  });
};

/**
 * Get detailed patient profile by ID
 * @param {number} patientId - Patient ID
 * @returns {Promise} Patient profile details
 */
export const getPatientProfile = (patientId) => {
  return api.get(`/patients/${patientId}/`);
};

/**
 * Get all patients (no filter)
 * @returns {Promise} List of all patients
 */
export const getAllPatients = () => {
  return api.get('/patients/');
};
