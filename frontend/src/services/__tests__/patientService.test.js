import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockApi, mockCookies } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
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

import Cookies from 'js-cookie';
import {
  createPatient,
  getAllPatients,
  getPatientHistory,
  getPatientIdByUsername,
  getPatientProfile,
  searchPatients,
  updatePatient,
} from '../patientService';

describe('patientService', () => {
  beforeEach(() => {
    mockApi.get.mockClear();
    mockApi.post.mockClear();
    mockApi.patch.mockClear();
    mockCookies.get.mockClear();
  });

  it('adds Authorization header when token exists', () => {
    Cookies.get.mockReturnValue('token-abc');
    const interceptor = mockApi.interceptors.request.use.mock.calls.at(-1)[0];

    const config = { headers: {} };
    const result = interceptor(config);

    expect(result.headers.Authorization).toBe('Bearer token-abc');
  });

  it('searches patients by term', () => {
    searchPatients('jane');
    expect(mockApi.get).toHaveBeenCalledWith('/patients/', {
      params: { search: 'jane' },
    });
  });

  it('gets one patient profile', () => {
    getPatientProfile(12);
    expect(mockApi.get).toHaveBeenCalledWith('/patients/12/');
  });

  it('gets all patients', () => {
    getAllPatients();
    expect(mockApi.get).toHaveBeenCalledWith('/patients/');
  });

  it('creates patient', () => {
    const payload = { first_name: 'Jane' };
    createPatient(payload);
    expect(mockApi.post).toHaveBeenCalledWith('/patients/', payload);
  });

  it('updates patient', () => {
    const payload = { address: '123 Main' };
    updatePatient(12, payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/patients/12/', payload);
  });

  it('gets patient id by username', () => {
    getPatientIdByUsername('john doe');
    expect(mockApi.get).toHaveBeenCalledWith('get_patient_id/?username=john%20doe');
  });

  it('gets patient history', () => {
    getPatientHistory();
    expect(mockApi.get).toHaveBeenCalledWith('/patients/history/');
  });
});
