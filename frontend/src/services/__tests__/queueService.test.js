import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockApi, mockCookies } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
    },
  },
  mockCookies: {
    get: vi.fn(),
  },
}));

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockApi),
  },
}));

vi.mock('js-cookie', () => ({
  default: mockCookies,
}));

import {
  addPatientTag,
  assignToDoctor,
  checkInPatient,
  deleteQueueEntry,
  getAvailableDoctors,
  getDoctorQueue,
  getPatientTags,
  getQueue,
  getQueueEntry,
  updatePatientTag,
  updateQueueEntry,
} from '../queueService';

describe('queueService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gets queue list', () => {
    getQueue();
    expect(mockApi.get).toHaveBeenCalledWith('/queue/');
  });

  it('gets doctor queue', () => {
    getDoctorQueue(8);
    expect(mockApi.get).toHaveBeenCalledWith('/queue/doctor/8/');
  });

  it('gets one queue entry', () => {
    getQueueEntry(21);
    expect(mockApi.get).toHaveBeenCalledWith('/queue/21/');
  });

  it('checks in patient', () => {
    const payload = { patient: 1, chief_complaint: 'headache' };
    checkInPatient(payload);
    expect(mockApi.post).toHaveBeenCalledWith('/queue/', payload);
  });

  it('updates queue entry', () => {
    const payload = { priority: 'high' };
    updateQueueEntry(21, payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/queue/21/', payload);
  });

  it('deletes queue entry', () => {
    deleteQueueEntry(21);
    expect(mockApi.delete).toHaveBeenCalledWith('/queue/21/');
  });

  it('gets available doctors', () => {
    getAvailableDoctors(21);
    expect(mockApi.get).toHaveBeenCalledWith('/queue/21/assign/');
  });

  it('assigns doctor', () => {
    const payload = { assigned_doctor: 5 };
    assignToDoctor(21, payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/queue/21/assign/', payload);
  });

  it('gets patient tags', () => {
    getPatientTags(21);
    expect(mockApi.get).toHaveBeenCalledWith('/queue/21/tags/');
  });

  it('adds patient tag', () => {
    const payload = { tag: 'High Risk' };
    addPatientTag(21, payload);
    expect(mockApi.post).toHaveBeenCalledWith('/queue/21/tags/', payload);
  });

  it('updates patient tag', () => {
    const payload = { notes: 'updated' };
    updatePatientTag(21, 9, payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/queue/21/tags/9/', payload);
  });
});
