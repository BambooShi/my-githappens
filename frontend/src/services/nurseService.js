/**
 * Nurse Service
 * API calls for nurse-specific features like todo tasks, patient management, etc.
 */

import { api } from './api.js';

// ===== Nurse Todo Task API =====

/**
 * Get all todos for the logged-in nurse
 * @returns {Promise} Axios response with todo list
 */
export const getNurseTodos = () => api.get('/nurse/todos/');

/**
 * Get only active (not completed) todos
 * @returns {Promise} Axios response with active todo list
 */
export const getActiveTodos = () => api.get('/nurse/todos/active/');

/**
 * Get only completed todos
 * @returns {Promise} Axios response with completed todo list
 */
export const getCompletedTodos = () => api.get('/nurse/todos/completed/');

/**
 * Create a new todo task
 * @param {Object} todoData - { task_description, note?, patient_name?, patient_room? }
 * @returns {Promise} Axios response with created todo
 */
export const createTodo = (todoData) => api.post('/nurse/todos/', todoData);

/**
 * Update a todo task
 * @param {number} id - Todo ID
 * @param {Object} todoData - Fields to update
 * @returns {Promise} Axios response with updated todo
 */
export const updateTodo = (id, todoData) => api.patch(`/nurse/todos/${id}/`, todoData);

/**
 * Delete a todo task
 * @param {number} id - Todo ID
 * @returns {Promise} Axios response
 */
export const deleteTodo = (id) => api.delete(`/nurse/todos/${id}/`);

/**
 * Toggle completion status of a todo
 * @param {number} id - Todo ID
 * @returns {Promise} Axios response with updated todo
 */
export const toggleTodoComplete = (id) => api.post(`/nurse/todos/${id}/toggle_complete/`);


// ===== Nurse Triage Note API =====

/**
 * Get triage note for a specific queue entry
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise} Axios response with triage note details
 */
export const getTriageNote = (queueEntryId) => api.get(`/triage-notes/${queueEntryId}/`);

/**
 * Create or update triage note for a specific queue entry
 * @param {number} queueEntryId - Queue entry ID
 * @param {Object} noteData - Triage note data (acuity_level, vitals, chief_complaint, notes)
 * @returns {Promise} Axios response with created/updated triage note
 */
export const upsertTriageNote = (queueEntryId, noteData) => api.put(`/triage-notes/${queueEntryId}/`, noteData);

/**
 * Finalize triage note for a specific queue entry (mark as complete)
 * @param {number} queueEntryId - Queue entry ID
 * @returns {Promise} Axios response with finalized triage note
 */
export const finalizeTriageNote = (queueEntryId) => api.post(`/triage-notes/${queueEntryId}/finalize/`);