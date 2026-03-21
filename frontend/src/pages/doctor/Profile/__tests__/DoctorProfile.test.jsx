import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';
import axios from 'axios';
import Cookies from 'js-cookie';
import { notifications } from '@mantine/notifications';

import DoctorProfile from '../DoctorProfile';

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('axios');
vi.mock('js-cookie');

vi.mock('@mantine/notifications', () => ({
    notifications: { show: vi.fn() },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

const ME_DATA = {
    user_id: 7,
    username: 'drjane',
    email: 'jane@hospital.com',
    first_name: 'Jane',
    last_name: 'Smith',
};

const PROFILE_DATA = {
    user_id: 7,
    employee_id: 'EMP-AB12-CD34',
    phone_number: '+1 416-555-0200',
    department: 'Internal Medicine',
    specialty: 'Cardiology',
    subspecialty: '',
    license_number: 'CPSO-123456',
    clinic_location: 'Room 204',
    emergency_contact_name: 'Bob Smith',
    emergency_contact_phone: '+1 416-555-0300',
};

function renderPage() {
    return render(
        <MantineProvider>
            <DoctorProfile />
        </MantineProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000/api');
    Cookies.get.mockReturnValue('fake-token');
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('DoctorProfile – loading', () => {
    it('shows a loader while fetching', () => {
        // Never resolves so loader stays visible
        axios.get.mockReturnValue(new Promise(() => {}));
        renderPage();
        expect(document.querySelector('.mantine-Loader-root')).toBeInTheDocument();
    });
});

describe('DoctorProfile – existing profile (edit mode)', () => {
    beforeEach(() => {
        axios.get
            .mockResolvedValueOnce({ data: ME_DATA })
            .mockResolvedValueOnce({ data: PROFILE_DATA });
    });

    it('renders "Doctor Profile" heading after load', async () => {
        renderPage();
        expect(await screen.findByText('Doctor Profile')).toBeInTheDocument();
    });

    it('displays the work email as read-only', async () => {
        renderPage();
        await screen.findByText('Doctor Profile');
        const emailInput = screen.getByDisplayValue('jane@hospital.com');
        expect(emailInput).toHaveAttribute('readonly');
    });

    it('displays the employee ID as read-only', async () => {
        renderPage();
        await screen.findByText('Doctor Profile');
        const empInput = screen.getByDisplayValue('EMP-AB12-CD34');
        expect(empInput).toHaveAttribute('readonly');
    });

    it('shows "Edit Profile" button in view mode', async () => {
        renderPage();
        expect(await screen.findByRole('button', { name: /edit profile/i })).toBeInTheDocument();
    });

    it('renders specialty value from the profile response', async () => {
        renderPage();
        await screen.findByText('Doctor Profile');
        expect(screen.getByDisplayValue('Cardiology')).toBeInTheDocument();
    });
});

describe('DoctorProfile – edit flow', () => {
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

        const specialtyInput = screen.getByDisplayValue('Cardiology');
        await user.clear(specialtyInput);
        await user.type(specialtyInput, 'Neurology');

        await user.click(screen.getByRole('button', { name: /cancel/i }));

        expect(screen.getByDisplayValue('Cardiology')).toBeInTheDocument();
    });

    it('sends a PATCH request with correct payload on Save', async () => {
        const user = userEvent.setup();
        axios.patch.mockResolvedValueOnce({ data: { ...PROFILE_DATA, specialty: 'Cardiology' } });

        renderPage();
        await user.click(await screen.findByRole('button', { name: /edit profile/i }));
        await user.click(screen.getByRole('button', { name: /save changes/i }));

        await waitFor(() => expect(axios.patch).toHaveBeenCalledTimes(1));

        const [, payload] = axios.patch.mock.calls[0];
        expect(payload).toMatchObject({
            phone_number: PROFILE_DATA.phone_number,
            specialty: PROFILE_DATA.specialty,
            department: PROFILE_DATA.department,
        });
        // Ensure read-only fields are NOT in the payload
        expect(payload).not.toHaveProperty('employee_id');
        expect(payload).not.toHaveProperty('email');
        expect(payload).not.toHaveProperty('first_name');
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

describe('DoctorProfile – create mode (404 from profile endpoint)', () => {
    beforeEach(() => {
        axios.get
            .mockResolvedValueOnce({ data: ME_DATA })
            .mockRejectedValueOnce({ response: { status: 404 } });
    });

    it('renders "Create Doctor Profile" heading', async () => {
        renderPage();
        expect(await screen.findByText('Create Doctor Profile')).toBeInTheDocument();
    });

    it('shows "Create Profile" button instead of Edit', async () => {
        renderPage();
        expect(await screen.findByRole('button', { name: /create profile/i })).toBeInTheDocument();
    });

    it('sends a POST request when Create Profile is clicked', async () => {
        const user = userEvent.setup();
        axios.post.mockResolvedValueOnce({ data: { ...PROFILE_DATA, employee_id: 'EMP-NEW1-0001' } });

        renderPage();
        await user.click(await screen.findByRole('button', { name: /create profile/i }));

        await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));

        const [, payload] = axios.post.mock.calls[0];
        expect(payload).not.toHaveProperty('employee_id');
        expect(payload).not.toHaveProperty('email');
    });
});

describe('DoctorProfile – error handling', () => {
    it('shows an error notification when /me/ fails', async () => {
        axios.get.mockRejectedValueOnce(new Error('Network Error'));
        renderPage();

        await waitFor(() =>
            expect(notifications.show).toHaveBeenCalledWith(
                expect.objectContaining({ color: 'red' })
            )
        );
    });
});
