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

import Cookies from 'js-cookie';
import {
  checkInDoctor,
  getAllDoctorAvailability,
  getTodayAvailability,
  updateAvailability,
} from '../doctorService';

describe('doctorService', () => {
  beforeEach(() => {
    mockApi.get.mockClear();
    mockApi.post.mockClear();
    mockApi.patch.mockClear();
    mockApi.delete.mockClear();
    mockCookies.get.mockClear();
  });

  it('adds Authorization header when token exists', () => {
    Cookies.get.mockReturnValue('token-123');
    const interceptor = mockApi.interceptors.request.use.mock.calls.at(-1)[0];

    const config = { headers: {} };
    const result = interceptor(config);

    expect(result.headers.Authorization).toBe('Bearer token-123');
  });

  it('does not add Authorization header when token is missing', () => {
    Cookies.get.mockReturnValue(undefined);
    const interceptor = mockApi.interceptors.request.use.mock.calls.at(-1)[0];

    const config = { headers: {} };
    const result = interceptor(config);

    expect(result.headers.Authorization).toBeUndefined();
  });

  it('gets today availability', () => {
    getTodayAvailability();
    expect(mockApi.get).toHaveBeenCalledWith('/doctor/availability/today/');
  });

  it('checks in doctor', () => {
    checkInDoctor();
    expect(mockApi.post).toHaveBeenCalledWith('/doctor/availability/check-in/');
  });

  it('updates availability', () => {
    const payload = { status: 'busy', current_patients: 3 };
    updateAvailability(payload);
    expect(mockApi.patch).toHaveBeenCalledWith('/doctor/availability/today/', payload);
  });

  it('gets all doctor availability', () => {
    getAllDoctorAvailability();
    expect(mockApi.get).toHaveBeenCalledWith('/doctor/availability/');
  });
});
