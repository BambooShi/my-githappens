// Core API utilities
/**
 * Services Index
 * Central export point for all service modules.
 * 
 * Usage:
 *   import { searchPatients, getQueue, assignToDoctor } from '@/services';
 */

// Nurse services
export {
  getNurseTodos,
  createTodo,
  toggleTodoComplete,
  deleteTodo
} from './nurseService';

// Patient services
export {
  searchPatients,
  getPatientProfile,
  getAllPatients
} from './patientService';

// Queue services
export {
  getQueue,
  getQueueEntry,
  checkInPatient,
  updateQueueEntry,
  deleteQueueEntry,
  getAvailableDoctors,
  assignToDoctor,
  getPatientTags,
  addPatientTag,
  updatePatientTag
} from './queueService';

// Doctor services
export {
  getTodayAvailability,
  checkInDoctor,
  updateAvailability,
  getAllDoctorAvailability,
} from './doctorService';

// Setting services
export {
  getUserSettings,
  updateUserSettings
} from './settingService';

// Re-export other existing services
export { healthCheck, uploadFile } from './api';
