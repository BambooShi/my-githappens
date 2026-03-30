import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import Cookies from 'js-cookie';

import TopBar from '../TopBar';

// ── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('js-cookie');

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal()),
    useNavigate: () => mockNavigate,
}));

vi.mock('@mantine/notifications', () => ({
    notifications: { show: vi.fn() },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderTopBar(props = {}) {
    return render(
        <MemoryRouter>
            <MantineProvider>
                <TopBar {...props} />
            </MantineProvider>
        </MemoryRouter>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    Cookies.get.mockImplementation((key) => {
        if (key === 'userRole') return 'nurse';
        if (key === 'accessToken') return 'fake-token';
        return undefined;
    });
    Cookies.remove = vi.fn();
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('TopBar – brand', () => {
    it('renders the brand name', () => {
        renderTopBar();
        expect(screen.getByText(/Healthcare OCR and Voice-To-Text System|OneClick-Med/i)).toBeInTheDocument();
    });
});

describe('TopBar – username and station display', () => {
    it('renders passed username', () => {
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });
        expect(screen.getByText('Jane Smith, RN')).toBeInTheDocument();
    });

    it('renders passed station', () => {
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });
        expect(screen.getByText('Station 4 – ER')).toBeInTheDocument();
    });
});

describe('TopBar – profile menu', () => {
    it('opens the profile menu when the avatar button is clicked', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));

        expect(await screen.findByText('View Profile')).toBeInTheDocument();
    });

    it('navigates to role profile page when "View Profile" is clicked', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));
        await user.click(await screen.findByText('View Profile'));

        expect(mockNavigate).toHaveBeenCalledWith('/nurse/profile');
    });

    it('navigates to /setting when "Settings" is clicked', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));
        await user.click(await screen.findByText('Settings'));

        expect(mockNavigate).toHaveBeenCalledWith('/setting');
    });

    it('removes auth cookies and navigates to "/" on Logout', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Jane Smith, RN', station: 'Station 4 – ER' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));
        await user.click(await screen.findByText('Logout'));

        expect(Cookies.remove).toHaveBeenCalledWith('accessToken');
        expect(Cookies.remove).toHaveBeenCalledWith('userRole');
        expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    it('shows role label from cookie in the menu header', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Jane Smith, RN' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));

        // "Nurse" = capitalised role from cookie
        expect(await screen.findByText('Nurse')).toBeInTheDocument();
    });
});

describe('TopBar – doctor role routing', () => {
    beforeEach(() => {
        Cookies.get.mockImplementation((key) => {
            if (key === 'userRole') return 'doctor';
            if (key === 'accessToken') return 'fake-token';
            return undefined;
        });
    });

    it('navigates to /doctor/profile for a doctor user', async () => {
        const user = userEvent.setup();
        renderTopBar({ username: 'Dr. John Doe', station: 'Cardiology' });

        await user.click(screen.getByRole('button', { name: /open profile menu/i }));
        await user.click(await screen.findByText('View Profile'));

        expect(mockNavigate).toHaveBeenCalledWith('/doctor/profile');
    });
});

describe('TopBar – showBackButton prop', () => {
    it('renders "Close Settings" button when showBackButton is true', () => {
        renderTopBar({ showBackButton: true });
        expect(screen.getByRole('button', { name: /close settings/i })).toBeInTheDocument();
    });

    it('does NOT render the avatar/profile menu button when showBackButton is true', () => {
        renderTopBar({ showBackButton: true });
        expect(screen.queryByRole('button', { name: /open profile menu/i })).not.toBeInTheDocument();
    });

    it('"Close Settings" navigates to dashboard', async () => {
        const user = userEvent.setup();
        renderTopBar({ showBackButton: true });

        await user.click(screen.getByRole('button', { name: /close settings/i }));

        expect(mockNavigate).toHaveBeenCalledWith('/nurse/dashboard');
    });
});

describe('TopBar – removed controls', () => {
    it('does not render notifications, activity history, or search input', () => {
        renderTopBar();
        expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /activity history/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /search/i })).not.toBeInTheDocument();
    });
});

describe('TopBar – brand click', () => {
    it('navigates to role home when the logo is clicked', async () => {
        const user = userEvent.setup();
        renderTopBar();

        await user.click(screen.getByText(/Healthcare OCR and Voice-To-Text System/i));
        expect(mockNavigate).toHaveBeenCalledWith('/nurse');
    });
});
