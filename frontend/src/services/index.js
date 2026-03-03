// Nurse services
export {
  getNurseTodos,
  createTodo,
  toggleTodoComplete,
  deleteTodo
} from './nurseService';

// Patient services (ready for implementation)
// export {
//   searchPatients,
//   getPatientProfile,
//   getAllPatients
// } from './patientService';

// Queue services (ready for implementation)
// export {
//   getQueue,
//   getQueueEntry,
//   checkInPatient,
//   updateQueueEntry,
//   deleteQueueEntry,
//   getAvailableDoctors,
//   assignToDoctor,
//   getPatientTags,
//   addPatientTag,
//   updatePatientTag
// } from './queueService';

// Core API utilities
export { healthCheck, uploadFile } from './api';
