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

// Interceptor to handle token refresh on 401 responses -- prolong access token is user is active
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried refreshing yet
    if (error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = Cookies.get('refreshToken');

      if (refreshToken) {
        try {
          const res = await axios.post(`${import.meta.env.VITE_API_URL}/token/refresh/`, {
            refresh: refreshToken,
          });

          const newAccessToken = res.data.access;
          Cookies.set('accessToken', newAccessToken);
          
          // Update the failed request with the new token and retry
          originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh token expired (after 10 hours), force logout
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Health check endpoint to verify backend connectivity
 * @returns {Promise} Axios response promise
 */
export const healthCheck = () => api.get('/healthcheck/')

export const uploadFile = async (file, fileType) =>{
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileType', fileType);

  return api.post('/upload/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}

//@param {Object} payload - Should contain patient_id, doc_type, and extracted_data (the hashmap) 
export const uploadOcr = async (payload) => {
  try {
    const response = await api.post('/upload/ocr/', payload);
    return response.data; 
  } catch (error) {
    console.error("API Error saving OCR:", error.response?.data || error.message);
    throw error;
  }
};

export const getScannedDocuments = () => api.get('/scanned-documents/')

export const fetchPatients = async (search = '') => {
  try {
    const response = await api.get(`/patients/?search=${search}`);
    
    const rawList = response.data.results || (Array.isArray(response.data) ? response.data : []);

    return rawList.map((p) => ({
      value: p.id.toString(), 
      label: `${p.patient_username} — ${p.patient_name}`, 
    }));
  } catch (error) {
    console.error("Fetch failed:", error);
    return [];
  }
};

export const transcribeAudio = async (formData) => {
  return api.post('/transcribe/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}
export const getPatientProfiles = () => api.get('/patients/')

export const getUserLoginStatus = () => api.get('/me/')

export const getPatientProfileByUserId = (userId) => api.get(`/patients/${userId}/`)

export const getPatientDirectoryEntries = () => api.get('/patient-directory/')

export const createPatientDirectoryEntry = (payload) =>
  api.post('/patient-directory/', payload)

export const updatePatientDirectoryEntry = (id, payload) =>
  api.patch(`/patient-directory/${id}/`, payload)

export const lookupPatientByUsername = (username) =>
  api.get(`/patients/lookup/${encodeURIComponent(username)}/`)

export const getDoctorSessionRecord = (queueEntryId) =>
  api.get(`/session-records/${queueEntryId}/`)

export const upsertDoctorSessionRecord = (queueEntryId, payload) =>
  api.put(`/session-records/${queueEntryId}/`, payload)

export const finalizeDoctorSessionRecord = (queueEntryId) =>
  api.post(`/session-records/${queueEntryId}/finalize/`)

export const getDoctorArchivedSessions = (page = 1, pageSize = 10) =>
  api.get('/doctor-patient-sessions/', {
    params: {
      page,
      page_size: pageSize,
    },
  })

export const getPatientArchivedSessions = (page = 1, pageSize = 10) =>
  api.get('/patient-doctor-sessions/', {
    params: {
      page,
      page_size: pageSize,
    },
  })
