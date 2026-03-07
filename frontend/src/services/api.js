/**
 * API Service
 * Core API configuration and general-purpose endpoints.
 * Uses Axios for HTTP requests and includes an interceptor to attach JWT tokens.
 * 
 * For feature-specific APIs, see:
 * - nurseService.js (nurse-related endpoints)
 */

import axios from 'axios'
import Cookies from 'js-cookie'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Interceptor to add JWT token to requests that require authentication
api.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Health check endpoint to verify backend connectivity
 * @returns {Promise} Axios response promise
 */
export const healthCheck = () => api.get('/healthcheck/')

/**
 * Upload a file to the backend for OCR/document processing
 * @param {File} file - The file to upload
 * @returns {Promise} Axios response with extracted text
 */
export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}

export const transcribeAudio = async (formData) => {
  return api.post('/transcribe/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}
export const getPatientDirectoryEntries = () => api.get('/patient-directory/')

export const createPatientDirectoryEntry = (payload) =>
  api.post('/patient-directory/', payload)

export const updatePatientDirectoryEntry = (id, payload) =>
  api.patch(`/patient-directory/${id}/`, payload)

export const lookupPatientByUsername = (username) =>
  api.get(`/patients/lookup/${encodeURIComponent(username)}/`)
