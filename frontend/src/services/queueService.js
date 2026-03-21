/**
 * Queue Service
 * Handles daily queue management operations.
 * Includes check-in, viewing queue, updating priorities, assigning to doctors, and tagging.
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

// ==================== Queue Management ====================

/**
 * Get today's queue entries (sorted by priority)
 * @returns {Promise} List of queue entries with patient details
 */
export const getQueue = () => {
  return api.get('/queue/');
};

/**
 * Get queue entries assigned to a specific doctor (excludes completed/cancelled)
 * @param {number} docId - Doctor user ID
 * @returns {Promise} List of queue entries assigned to that doctor
 */
export const getDoctorQueue = (docId) => {
  return api.get(`/queue/doctor/${docId}/`);
};

/**
 * Get details of a specific queue entry
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise} Queue entry details
 */
export const getQueueEntry = (queueEntryId) => {
  return api.get(`/queue/${queueEntryId}/`);
};

/**
 * Check in a patient to the queue
 * @param {Object} checkInData - Check-in information
 * @param {number} checkInData.patient - Patient ID
 * @param {number} checkInData.priority - Priority level (1-5)
 * @param {string} checkInData.chief_complaint - Patient's chief complaint
 * @param {string} [checkInData.triage_notes] - Triage notes (optional)
 * @param {number} [checkInData.triage_nurse] - Triage nurse ID (optional)
 * @returns {Promise} Created queue entry
 */
export const checkInPatient = (checkInData) => {
  return api.post('/queue/', checkInData);
};

/**
 * Update queue entry (priority, status, notes)
 * @param {number} queueEntryId - Queue entry ID
 * @param {Object} updateData - Data to update
 * @param {number} [updateData.priority] - New priority level
 * @param {string} [updateData.status] - New status (waiting, in_progress, completed, cancelled)
 * @param {string} [updateData.chief_complaint] - Updated complaint
 * @param {string} [updateData.triage_notes] - Updated notes
 * @returns {Promise} Updated queue entry
 */
export const updateQueueEntry = (queueEntryId, updateData) => {
  return api.patch(`/queue/${queueEntryId}/`, updateData);
};

/**
 * Delete a queue entry
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise}
 */
export const deleteQueueEntry = (queueEntryId) => {
  return api.delete(`/queue/${queueEntryId}/`);
};

// ==================== Doctor Assignment ====================

/**
 * Get available doctors for assignment
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise} List of available doctors with capacity info
 */
export const getAvailableDoctors = (queueEntryId) => {
  return api.get(`/queue/${queueEntryId}/assign/`);
};

/**
 * Assign patient to a doctor
 * @param {number} queueEntryId - Queue entry ID
 * @param {Object} assignmentData - Assignment information
 * @param {number} assignmentData.assigned_doctor - Doctor ID to assign to
 * @param {string} [assignmentData.assignment_notes] - Optional assignment notes
 * @returns {Promise} Updated queue entry with assignment
 */
export const assignToDoctor = (queueEntryId, assignmentData) => {
  return api.patch(`/queue/${queueEntryId}/assign/`, assignmentData);
};

// ==================== Patient Tags ====================

/**
 * Get all tags for a queue entry
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise} List of tags
 */
export const getPatientTags = (queueEntryId) => {
  return api.get(`/queue/${queueEntryId}/tags/`);
};

/**
 * Add a tag to a patient in the queue
 * @param {number} queueEntryId - Queue entry ID
 * @param {Object} tagData - Tag information
 * @param {string} tagData.tag - Tag name (e.g., "High Risk", "Diabetic")
 * @param {string} [tagData.notes] - Optional notes about the tag
 * @returns {Promise} Created tag
 */
export const addPatientTag = (queueEntryId, tagData) => {
  return api.post(`/queue/${queueEntryId}/tags/`, tagData);
};

/**
 * Update an existing tag
 * @param {number} queueEntryId - Queue entry ID
 * @param {number} tagId - Tag ID
 * @param {Object} updateData - Updated tag data
 * @param {string} [updateData.tag] - New tag name
 * @param {string} [updateData.notes] - Updated notes
 * @returns {Promise} Updated tag
 */
export const updatePatientTag = (queueEntryId, tagId, updateData) => {
  return api.patch(`/queue/${queueEntryId}/tags/${tagId}/`, updateData);
};
