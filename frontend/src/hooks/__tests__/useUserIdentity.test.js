import { renderHook, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import axios from 'axios';
import Cookies from 'js-cookie';

import { useUserIdentity } from '../useUserIdentity';

vi.mock('axios');
vi.mock('js-cookie');

const API = 'http://localhost:8000/api';

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_API_URL', API);
    Cookies.get.mockReturnValue('fake-token');
});

describe('useUserIdentity – doctor', () => {
    it('formats display name as "Dr. First Last"', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Jane', last_name: 'Smith', role: 'doctor' } })
            .mockResolvedValueOnce({ data: { specialty: 'Cardiology' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Dr. Jane Smith'));
    });

    it('uses specialty as subtitle', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Jane', last_name: 'Smith', role: 'doctor' } })
            .mockResolvedValueOnce({ data: { specialty: 'Cardiology' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.subtitle).toBe('Cardiology'));
    });

    it('subtitle falls back to "Unknown" when profile fetch fails', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Jane', last_name: 'Smith', role: 'doctor' } })
            .mockRejectedValueOnce(new Error('404'));

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Dr. Jane Smith'));
        expect(result.current.subtitle).toBe('Unknown');
    });

    it('subtitle falls back to "Unknown" when specialty is empty', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Jane', last_name: 'Smith', role: 'doctor' } })
            .mockResolvedValueOnce({ data: { specialty: '' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.subtitle).toBe('Unknown'));
    });

    it('displayName is "Unknown" when doctor has no name', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: '', last_name: '', role: 'doctor' } })
            .mockResolvedValueOnce({ data: { specialty: 'Cardiology' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Unknown'));
    });
});

describe('useUserIdentity – nurse', () => {
    it('formats display name as "First Last, RN"', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Sarah', last_name: 'Jones', role: 'nurse' } })
            .mockResolvedValueOnce({ data: { station: 'Station 4 – ER' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Sarah Jones, RN'));
    });

    it('uses station as subtitle', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Sarah', last_name: 'Jones', role: 'nurse' } })
            .mockResolvedValueOnce({ data: { station: 'Station 4 – ER' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.subtitle).toBe('Station 4 – ER'));
    });

    it('subtitle falls back to "Unknown" when station is empty', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: 'Sarah', last_name: 'Jones', role: 'nurse' } })
            .mockResolvedValueOnce({ data: { station: '' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.subtitle).toBe('Unknown'));
    });

    it('displayName is "Unknown" when nurse has no name', async () => {
        axios.get
            .mockResolvedValueOnce({ data: { first_name: '', last_name: '', role: 'nurse' } })
            .mockResolvedValueOnce({ data: { station: 'Station 4' } });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Unknown'));
    });
});

describe('useUserIdentity – patient', () => {
    it('formats display name as full name', async () => {
        axios.get.mockResolvedValueOnce({
            data: { first_name: 'Bob', last_name: 'Brown', role: 'patient', username: 'bobb' },
        });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Bob Brown'));
    });

    it('falls back to username when patient has no name', async () => {
        axios.get.mockResolvedValueOnce({
            data: { first_name: '', last_name: '', role: 'patient', username: 'bobb' },
        });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('bobb'));
    });

    it('subtitle is empty string for patient', async () => {
        axios.get.mockResolvedValueOnce({
            data: { first_name: 'Bob', last_name: 'Brown', role: 'patient', username: 'bobb' },
        });

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Bob Brown'));
        expect(result.current.subtitle).toBe('');
    });
});

describe('useUserIdentity – error handling', () => {
    it('returns "Unknown" for both when /me/ fails', async () => {
        axios.get.mockRejectedValueOnce(new Error('Network error'));

        const { result } = renderHook(() => useUserIdentity());
        await waitFor(() => expect(result.current.displayName).toBe('Unknown'));
        expect(result.current.subtitle).toBe('Unknown');
    });

    it('starts with "Unknown" defaults before fetch resolves', () => {
        // Never resolves — verifies initial state
        axios.get.mockReturnValue(new Promise(() => {}));

        const { result } = renderHook(() => useUserIdentity());
        expect(result.current.displayName).toBe('Unknown');
        expect(result.current.subtitle).toBe('Unknown');
    });
});
