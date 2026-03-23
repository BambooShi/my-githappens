import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockApi, mockCookies, mockAxiosPost } = vi.hoisted(() => {
  const apiFn = vi.fn();
  apiFn.get = vi.fn();
  apiFn.post = vi.fn();
  apiFn.patch = vi.fn();
  apiFn.put = vi.fn();
  apiFn.interceptors = {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  };

  return {
    mockApi: apiFn,
    mockCookies: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    },
    mockAxiosPost: vi.fn(),
  };
});

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockApi),
    post: mockAxiosPost,
  },
}));

vi.mock('js-cookie', () => ({
  default: mockCookies,
}));

import {
  api,
  createPatientDirectoryEntry,
  fetchPatients,
  finalizeDoctorSessionRecord,
  getDoctorArchivedSessions,
  getDoctorSessionRecord,
  getPatientDirectoryEntries,
  getPatientProfileByUserId,
  getPatientProfiles,
  getUserLoginStatus,
  healthCheck,
  lookupPatientByUsername,
  transcribeAudio,
  updatePatientDirectoryEntry,
  uploadFile,
  uploadOcr,
  upsertDoctorSessionRecord,
} from '../api.js';

describe('api service', () => {
  beforeEach(() => {
    mockApi.get.mockClear();
    mockApi.post.mockClear();
    mockApi.patch.mockClear();
    mockApi.put.mockClear();
    mockApi.mockClear();
    mockAxiosPost.mockClear();
    mockCookies.get.mockClear();
    mockCookies.set.mockClear();
    mockCookies.remove.mockClear();
  });

  it('adds Authorization header in request interceptor when access token exists', () => {
    mockCookies.get.mockImplementation((key) => (key === 'accessToken' ? 'token-123' : undefined));

    const requestInterceptor = mockApi.interceptors.request.use.mock.calls[0][0];
    const config = { headers: {} };

    const result = requestInterceptor(config);

    expect(result.headers.Authorization).toBe('Bearer token-123');
  });

  it('retries request with refreshed token on 401 response', async () => {
    mockCookies.get.mockImplementation((key) => (key === 'refreshToken' ? 'refresh-1' : undefined));
    mockAxiosPost.mockResolvedValue({ data: { access: 'new-token' } });
    mockApi.mockResolvedValue({ data: { ok: true } });

    const responseErrorHandler = mockApi.interceptors.response.use.mock.calls[0][1];
    const originalRequest = { headers: {}, _retry: false };

    await responseErrorHandler({
      response: { status: 401 },
      config: originalRequest,
    });

    expect(mockCookies.set).toHaveBeenCalledWith('accessToken', 'new-token');
    expect(originalRequest.headers.Authorization).toBe('Bearer new-token');
    expect(mockApi).toHaveBeenCalledWith(originalRequest);
  });

  it('maps patient search results and returns empty array on error', async () => {
    mockApi.get.mockResolvedValueOnce({
      data: {
        results: [{ id: 2, patient_username: 'jane', patient_name: 'Jane Doe' }],
      },
    });

    const mapped = await fetchPatients('j');
    expect(mapped).toEqual([{ value: '2', label: 'jane — Jane Doe' }]);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockApi.get.mockRejectedValueOnce(new Error('boom'));

    const fallback = await fetchPatients('x');
    expect(fallback).toEqual([]);

    errorSpy.mockRestore();
  });

  it('calls upload and transcription endpoints with form-data headers', async () => {
    const formData = new FormData();

    await uploadFile(new Blob(['abc']), 'pdf');
    expect(mockApi.post).toHaveBeenCalledWith('/upload/', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    await transcribeAudio(formData);
    expect(mockApi.post).toHaveBeenCalledWith('/transcribe/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });

  it('handles uploadOcr success and rethrows errors', async () => {
    mockApi.post.mockResolvedValueOnce({ data: { id: 1 } });
    await expect(uploadOcr({ doc_type: 'note' })).resolves.toEqual({ id: 1 });

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = { response: { data: { detail: 'bad' } }, message: 'failed' };
    mockApi.post.mockRejectedValueOnce(err);

    await expect(uploadOcr({})).rejects.toBe(err);
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });

  it('calls general API wrapper endpoints', () => {
    healthCheck();
    getPatientProfiles();
    getUserLoginStatus();
    getPatientProfileByUserId(12);
    getPatientDirectoryEntries();
    createPatientDirectoryEntry({});
    updatePatientDirectoryEntry(4, { x: 1 });
    lookupPatientByUsername('john doe');
    getDoctorSessionRecord(7);
    upsertDoctorSessionRecord(7, { a: 1 });
    finalizeDoctorSessionRecord(7);
    getDoctorArchivedSessions(2, 5);

    expect(mockApi.get).toHaveBeenCalledWith('/healthcheck/');
    expect(mockApi.get).toHaveBeenCalledWith('/patients/');
    expect(mockApi.get).toHaveBeenCalledWith('/me/');
    expect(mockApi.get).toHaveBeenCalledWith('/patients/12/');
    expect(mockApi.get).toHaveBeenCalledWith('/patient-directory/');
    expect(mockApi.post).toHaveBeenCalledWith('/patient-directory/', {});
    expect(mockApi.patch).toHaveBeenCalledWith('/patient-directory/4/', { x: 1 });
    expect(mockApi.get).toHaveBeenCalledWith('/patients/lookup/john%20doe/');
    expect(mockApi.get).toHaveBeenCalledWith('/session-records/7/');
    expect(mockApi.put).toHaveBeenCalledWith('/session-records/7/', { a: 1 });
    expect(mockApi.post).toHaveBeenCalledWith('/session-records/7/finalize/');
    expect(mockApi.get).toHaveBeenCalledWith('/doctor-patient-sessions/', {
      params: { page: 2, page_size: 5 },
    });

    expect(api).toBe(mockApi);
  });
});
