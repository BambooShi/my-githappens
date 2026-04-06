/**
 * Patient Service
 * Handles patient profile search and retrieval.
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

export const createPatient = (patientData) => {
  return api.post('/patients/', patientData);
};

export const updatePatient = (patientId, patientData) => {
  return api.patch(`/patients/${patientId}/`, patientData);
};

export const getPatientIdByUsername = (username) => {
  return api.get(`get_patient_id/?username=${encodeURIComponent(username)}`);
}

export const getPatientHistory = () => {
  return api.get('/patients/history/');
};

/**
 * Get all consultations for a patient (both completed and open)
 * Fetches from patient history (archived sessions) and current queue
 * @param {number} patientUserId - Patient user ID
 * @returns {Promise} List of consultations
 */
export const getPatientConsultations = async (patientUserId) => {
  try {
    // Fetch all queue entries and filter for this patient
    const queueResponse = await api.get('/queue/');
    const queueEntries = Array.isArray(queueResponse.data) ? queueResponse.data : queueResponse.data.results || [];
    const patientQueueEntries = queueEntries.filter(entry => entry.patient === patientUserId);
    
    return {
      data: patientQueueEntries,
      status: 200
    };
  } catch (error) {
    console.error('Error fetching patient consultations:', error);
    return {
      data: [],
      status: 500
    };
  }
};