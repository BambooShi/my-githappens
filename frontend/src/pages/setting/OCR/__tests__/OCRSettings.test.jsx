import { render, screen } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import OCRSettings from '../OCRSettings';

// ── Mocks ─────────────────────────────────────────────────────────────────────

const { mockGetUserSettings, mockUpdateUserSettings, mockCookiesGet } = vi.hoisted(() => ({
    mockGetUserSettings: vi.fn(),
    mockUpdateUserSettings: vi.fn(),
    mockCookiesGet: vi.fn(),
}));

vi.mock('../../../../services/settingService', () => ({
    getUserSettings: mockGetUserSettings,
    updateUserSettings: mockUpdateUserSettings,
}));

vi.mock('js-cookie', () => ({
    default: { get: mockCookiesGet },
}));

vi.mock('@mantine/notifications', () => ({
    notifications: { show: vi.fn() },
}));

// ── Helper ────────────────────────────────────────────────────────────────────

function renderPage() {
    return render(
        <MantineProvider>
            <OCRSettings />
        </MantineProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    // Default: unauthenticated, no backend calls triggered
    mockCookiesGet.mockReturnValue(undefined);
    mockGetUserSettings.mockResolvedValue({ data: { low_light_mode: true } });
    mockUpdateUserSettings.mockResolvedValue({ data: {} });
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('OCRSettings – rendering', () => {
    it('renders without crashing', () => {
        renderPage();
        expect(screen.getByText('Low-Light Enhancement')).toBeInTheDocument();
    });

    it('renders the Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });
});

describe('OCRSettings – coming soon', () => {
    it('renders the coming soon alert', () => {
        renderPage();
        expect(screen.getByText('Coming Soon')).toBeInTheDocument();
        expect(screen.getByText(/OCR integration is coming soon/i)).toBeInTheDocument();
    });

    it('low-light enhancement switch is disabled', () => {
        renderPage();
        expect(screen.getByRole('switch', { name: 'Enhanced contrast enabled' })).toBeDisabled();
    });
});

describe('OCRSettings – language select', () => {
    it('renders the OCR Language Detection label', () => {
        renderPage();
        expect(screen.getByText('OCR Language Detection')).toBeInTheDocument();
    });
});

describe('OCRSettings – settings persistence', () => {
    it('does not call getUserSettings when OCR settings are coming soon', async () => {
        mockCookiesGet.mockImplementation((key) => {
            if (key === 'accessToken') return 'fake-token';
            if (key === 'settingsUserKey') return 'testuser';
            return undefined;
        });
        renderPage();
        await waitFor(() => expect(screen.getByText('Coming Soon')).toBeInTheDocument());
        expect(mockGetUserSettings).not.toHaveBeenCalled();
    });

    it('uses localStorage fallback value for display', async () => {
        localStorage.setItem('settings:anon:lowLightMode', 'false');
        renderPage();
        await waitFor(() => {
            expect(screen.getByRole('switch', { name: 'Standard processing' })).toBeInTheDocument();
        });
    });

    it('does not call updateUserSettings automatically (controls are disabled)', async () => {
        mockCookiesGet.mockImplementation((key) => {
            if (key === 'accessToken') return 'fake-token';
            if (key === 'settingsUserKey') return 'testuser';
            return undefined;
        });
        renderPage();
        await waitFor(() => expect(screen.getByText('Coming Soon')).toBeInTheDocument());
        expect(mockUpdateUserSettings).not.toHaveBeenCalled();
    });
});
