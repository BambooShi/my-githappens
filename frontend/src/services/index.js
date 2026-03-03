/**
 * Services Index
 * Central export point for all service modules.
 * 
 * Usage:
 *   import { searchPatients, getQueue, assignToDoctor } from '@/services';
 */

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

// Re-export existing services
export { healthCheck, uploadFile } from './api';
