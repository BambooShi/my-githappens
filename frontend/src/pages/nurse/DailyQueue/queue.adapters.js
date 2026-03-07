/**
 * Queue Adapters
 * 
 * Design Pattern - Adapter Pattern: 
 * Converts backend data objects into UI-friendly shapes used by components.
 * 
 * Why this was used:
 * Keeps API contracts (patient_name, assigned_doctor, etc.) out of component logic.
 * Allows UI components to use backend data without needing to know about backend field names or formats.
 * Prevents redefinition on every render.
 * 
 * Problem it solves:
 * Decouples UI from backend DTOs; single source of truth for frontend data transforms.
 * 
 * Extensibility/Maintainability impact:
 * If the API contract changes, can fix here once, not in 10 places.
 */

const formatCheckInTime = (dateTime) => {
  if (!dateTime) return '';
  try {
    return new Date(dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

const toUiTag = (tag) => ({
  id: tag.id,
  name: tag.label,
  notes: tag.description,
  color: tag.color || 'blue',
  isActive: tag.is_active,
});

export const queueAdapter = {
  /**
   * Format time string into HH:MM display.
   */
  formatCheckInTime,

  /**
   * Convert backend tag to UI tag model.
   */
  toUiTag,

  /**
   * Convert backend queue entry to UI patient card model.
   * Includes transformed tags and triage notes.
   */
  toUiPatient: (entry, tags = [], localTriageNote = '') => ({
    id: entry.id,
    patientUserId: entry.patient,
    name: entry.patient_name || 'Unknown Patient',
    username: entry.patient_username || '',
    reason: entry.chief_complaint || '',
    status: entry.status,
    priority: entry.priority,
    assignedDoctor: entry.assigned_doctor ? String(entry.assigned_doctor) : null,
    assignedDoctorName: entry.assigned_doctor_name || null,
    triageNotes: entry.triage_notes || localTriageNote,
    checkInTime: formatCheckInTime(entry.check_in_time),
    tags: tags.map((t) => (typeof t.label === 'string' ? toUiTag(t) : t)),
  }),

  /**
   * Converts backend patient search result to UI patient search
   * result model for check-in form.
   */
  toUiPatientSearchResult: (result) => ({
    id: result.id,
    user: result.user,
    name: result.patient_name,
    mrn: result.medical_record_number,
    age: result.age,
    gender: result.gender,
    username: result.patient_username,
  }),

  // ===== Request Adapters (UI → API) =====
  
  /**
   * Convert UI tag form data to API payload for tag creation.
   * @param {number} queueEntryId - The queue entry ID
   * @param {object} tagData - UI tag data: { name, notes, color }
   * @returns {object} API payload: { queue_entry, tag_type, label, description, color }
   */
  toApiTag: (queueEntryId, tagData) => ({
    queue_entry: queueEntryId,
    tag_type: 'note',
    label: (tagData.name || '').trim(),
    description: (tagData.notes || '').trim(),
    color: tagData.color || 'blue',
  }),

  /**
   * Convert UI tag update to API payload for tag soft-delete.
   * @param {object} updates - Fields to update, e.g., { isActive: false }
   * @returns {object} API payload: { is_active: false }
   */
  toApiTagUpdate: (updates) => ({
    is_active: updates.isActive !== undefined ? updates.isActive : true,
  }),
};
