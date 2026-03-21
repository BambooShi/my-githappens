/**
 * Doctor Service
 * Handles doctor availability check-in, status updates, and shift management.
 */

import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ==================== Doctor Availability ====================

/**
 * Get today's availability record for the authenticated doctor.
 * Returns 404 if the doctor has not checked in yet.
 * @returns {Promise} Today's DoctorAvailability record
 */
export const getTodayAvailability = () => {
  return api.get('/doctor/availability/today/');
};

/**
 * Check in for today's shift (idempotent — safe to call if already checked in).
 * @returns {Promise} Created or existing DoctorAvailability record
 */
export const checkInDoctor = () => {
  return api.post('/doctor/availability/check-in/');
};

/**
 * Update today's availability record (status, patient counts, etc.).
 * @param {Object} data - Fields to update
 * @param {string} [data.status] - 'available' | 'busy' | 'on_break' | 'offline'
 * @param {number} [data.current_patients] - Current patient count
 * @param {number} [data.max_patients] - Max patient capacity
 * @returns {Promise} Updated DoctorAvailability record
 */
export const updateAvailability = (data) => {
  return api.patch('/doctor/availability/today/', data);
};

/**
 * Get all doctors' availability for today (nurse-facing).
 * @returns {Promise} List of DoctorAvailability records
 */
export const getAllDoctorAvailability = () => {
  return api.get('/doctor/availability/');
};
