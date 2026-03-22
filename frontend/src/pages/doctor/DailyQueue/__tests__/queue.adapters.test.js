import { describe, expect, it } from 'vitest';

import { queueAdapter } from '../queue.adapters.js';

describe('doctor queueAdapter', () => {
  it('formats check-in time and handles empty values', () => {
    expect(queueAdapter.formatCheckInTime('2026-03-22T15:45:00.000Z')).toMatch(/\d{2}:\d{2}/);
    expect(queueAdapter.formatCheckInTime('')).toBe('');
  });

  it('maps backend tag and entry models to UI patient model', () => {
    const entry = {
      id: 11,
      patient: 99,
      patient_name: 'Jane Doe',
      patient_username: 'jdoe',
      chief_complaint: 'Headache',
      status: 'checked_in',
      priority: 'high',
      assigned_doctor: 7,
      assigned_doctor_name: 'Dr. Strange',
      check_in_time: '2026-03-22T15:45:00.000Z',
    };

    const tags = [{ id: 1, label: 'Fall Risk', description: 'Use assistance', color: 'red', is_active: true }];

    const patient = queueAdapter.toUiPatient(entry, tags, 'Local note');

    expect(patient).toEqual(
      expect.objectContaining({
        id: 11,
        patientUserId: 99,
        name: 'Jane Doe',
        username: 'jdoe',
        reason: 'Headache',
        assignedDoctor: '7',
        assignedDoctorName: 'Dr. Strange',
        triageNotes: 'Local note',
      })
    );
    expect(patient.tags[0]).toEqual(expect.objectContaining({ name: 'Fall Risk', color: 'red' }));
  });

  it('converts patient search results and API payloads', () => {
    const searchResult = queueAdapter.toUiPatientSearchResult({
      id: 5,
      user: 88,
      patient_name: 'Alex Lee',
      medical_record_number: 'MRN123',
      age: 34,
      gender: 'male',
      patient_username: 'alee',
    });

    expect(searchResult).toEqual(expect.objectContaining({ name: 'Alex Lee', mrn: 'MRN123', username: 'alee' }));

    const createPayload = queueAdapter.toApiTag(11, { name: '  Flag  ', notes: '  needs monitoring  ', color: 'orange' });
    expect(createPayload).toEqual({
      queue_entry: 11,
      tag_type: 'note',
      label: 'Flag',
      description: 'needs monitoring',
      color: 'orange',
    });

    expect(queueAdapter.toApiTagUpdate({ isActive: false })).toEqual({ is_active: false });
    expect(queueAdapter.toApiTagUpdate({})).toEqual({ is_active: true });
  });
});
