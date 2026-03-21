import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';
import axios from 'axios';
import Cookies from 'js-cookie';
import { notifications } from '@mantine/notifications';

import NurseProfile from '../NurseProfile';

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('axios');
vi.mock('js-cookie');

vi.mock('@mantine/notifications', () => ({
    notifications: { show: vi.fn() },
}));

// ── Fixtures ──────────────────────────────────────────────────────────────────

const ME_DATA = {
    user_id: 9,
    username: 'nursesarah',
    email: 'sarah@hospital.com',
    first_name: 'Sarah',
    last_name: 'Jones',
};

const PROFILE_DATA = {
    user_id: 9,
    employee_id: 'EMP-EF56-GH78',
    phone_number: '+1 416-555-0100',
    department: 'Emergency',
    station: 'Station 4 – ER',
    role_title: 'RN',
    license_number: 'CNO-654321',
    emergency_contact_name: 'Tom Jones',
    emergency_contact_phone: '+1 416-555-0400',
};

// ── Helper ────────────────────────────────────────────────────────────────────

function renderPage() {
    return render(
        <MantineProvider>
            <NurseProfile />
        </MantineProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api');
    Cookies.get.mockReturnValue('fake-token');
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('NurseProfile – loading', () => {
    it('shows a loader while fetching', () => {
        axios.get.mockReturnValue(new Promise(() => {}));
        renderPage();
        expect(document.querySelector('.mantine-Loader-root')).toBeInTheDocument();
    });
});

describe('NurseProfile – existing profile', () => {
    beforeEach(() => {
        axios.get
            .mockResolvedValueOnce({ data: ME_DATA })
            .mockResolvedValueOnce({ data: PROFILE_DATA });
    });

    it('renders "Nurse Profile" heading after load', async () => {
        renderPage();
        expect(await screen.findByText('Nurse Profile')).toBeInTheDocument();
    });

    it('displays email as read-only', async () => {
        renderPage();
        await screen.findByText('Nurse Profile');
        expect(screen.getByDisplayValue('sarah@hospital.com')).toHaveAttribute('readonly');
    });

    it('displays employee ID as read-only', async () => {
        renderPage();
        await screen.findByText('Nurse Profile');
        expect(screen.getByDisplayValue('EMP-EF56-GH78')).toHaveAttribute('readonly');
    });

    it('displays station value', async () => {
        renderPage();
        await screen.findByText('Nurse Profile');
        expect(screen.getByDisplayValue('Station 4 – ER')).toBeInTheDocument();
    });

    it('shows "Edit Profile" button in view mode', async () => {
        renderPage();
        expect(await screen.findByRole('button', { name: /edit profile/i })).toBeInTheDocument();
    });
});

describe('NurseProfile – edit flow', () => {
    beforeEach(() => {
        axios.get
            .mockResolvedValueOnce({ data: ME_DATA })
            .mockResolvedValueOnce({ data: PROFILE_DATA });
    });

    it('shows Save and Cancel buttons after clicking Edit Profile', async () => {
        const user = userEvent.setup();
        renderPage();
        await user.click(await screen.findByRole('button', { name: /edit profile/i }));

        expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('restores original values when Cancel is clicked', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(await screen.findByRole('button', { name: /edit profile/i }));

        const stationInput = screen.getByDisplayValue('Station 4 – ER');
        await user.clear(stationInput);
        await user.type(stationInput, 'ICU');

        await user.click(screen.getByRole('button', { name: /cancel/i }));

        expect(screen.getByDisplayValue('Station 4 – ER')).toBeInTheDocument();
    });

    it('sends PATCH with correct payload and omits read-only fields', async () => {
        const user = userEvent.setup();
        axios.patch.mockResolvedValueOnce({ data: PROFILE_DATA });

        renderPage();
        await user.click(await screen.findByRole('button', { name: /edit profile/i }));
        await user.click(screen.getByRole('button', { name: /save changes/i }));

        await waitFor(() => expect(axios.patch).toHaveBeenCalledTimes(1));

        const [, payload] = axios.patch.mock.calls[0];
        expect(payload).toMatchObject({
            station: 'Station 4 – ER',
            department: 'Emergency',
        });
        expect(payload).not.toHaveProperty('employee_id');
        expect(payload).not.toHaveProperty('email');
        expect(payload).not.toHaveProperty('first_name');
        expect(payload).not.toHaveProperty('last_name');
    });

    it('shows success notification after save', async () => {
        const user = userEvent.setup();
        axios.patch.mockResolvedValueOnce({ data: PROFILE_DATA });

        renderPage();
        await user.click(await screen.findByRole('button', { name: /edit profile/i }));
        await user.click(screen.getByRole('button', { name: /save changes/i }));

        await waitFor(() =>
            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({ color: 'blue' })
            )
        );
    });
});

describe('NurseProfile – create mode (404)', () => {
    beforeEach(() => {
        axios.get
            .mockResolvedValueOnce({ data: ME_DATA })
            .mockRejectedValueOnce({ response: { status: 404 } });
    });

    it('renders "Create Nurse Profile" heading', async () => {
        renderPage();
        expect(await screen.findByText('Create Nurse Profile')).toBeInTheDocument();
    });

    it('sends POST request without read-only fields', async () => {
        const user = userEvent.setup();
        axios.post.mockResolvedValueOnce({ data: { ...PROFILE_DATA, employee_id: 'EMP-XX99-YY00' } });

        renderPage();
        await user.click(await screen.findByRole('button', { name: /create profile/i }));

        await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));

        const [, payload] = axios.post.mock.calls[0];
        expect(payload).not.toHaveProperty('employee_id');
        expect(payload).not.toHaveProperty('email');
    });
});

describe('NurseProfile – errors', () => {
    it('shows error notification when /me/ fails', async () => {
        axios.get.mockRejectedValueOnce(new Error('Network error'));
        renderPage();

        await waitFor(() =>
            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({ color: 'red' })
            )
        );
    });
});
