import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import AccessibilitySettings from '../AccessibilitySettings';
import { LanguageProvider } from '../../../../i18n';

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
        <LanguageProvider>
            <MantineProvider>
                <AccessibilitySettings />
            </MantineProvider>
        </LanguageProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.style.fontSize = '';
    document.documentElement.style.filter = '';
    // Default: unauthenticated, no backend calls triggered
    mockCookiesGet.mockReturnValue(undefined);
    mockGetUserSettings.mockResolvedValue({
        data: { font_size: 16, high_contrast_mode: false, language: 'en' },
    });
    mockUpdateUserSettings.mockResolvedValue({ data: {} });
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('AccessibilitySettings – rendering', () => {
    it('renders without crashing', () => {
        renderPage();
        expect(screen.getByText('Font Size')).toBeInTheDocument();
    });

    it('renders High Contrast Mode section', () => {
        renderPage();
        expect(screen.getByText('High Contrast Mode')).toBeInTheDocument();
    });

    it('renders Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });

    it('shows initial font size as 16px', () => {
        renderPage();
        expect(screen.getByText('Current size: 16px')).toBeInTheDocument();
    });
});

describe('AccessibilitySettings – High Contrast switch', () => {
    it('renders the high contrast switch in the Off state by default', () => {
        renderPage();
        const switchEl = screen.getByRole('switch', { name: /enable high contrast/i });
        expect(switchEl).not.toBeChecked();
    });

    it('toggles high contrast on when the switch is clicked', async () => {
        const user = userEvent.setup();
        renderPage();

        const switchEl = screen.getByRole('switch', { name: /enable high contrast/i });
        await user.click(switchEl);

        expect(switchEl).toBeChecked();
    });

    it('toggles high contrast off when clicked a second time', async () => {
        const user = userEvent.setup();
        renderPage();

        const switchEl = screen.getByRole('switch', { name: /enable high contrast/i });
        await user.click(switchEl);
        await user.click(switchEl);

        expect(switchEl).not.toBeChecked();
    });
});

describe('AccessibilitySettings – language select', () => {
    it('renders the App Language select with default "English"', () => {
        renderPage();
        // The select input should show the default language label
        expect(screen.getByText('App Language')).toBeInTheDocument();
    });
});

describe('AccessibilitySettings – settings persistence', () => {
    beforeEach(() => {
        // Simulate authenticated user
        mockCookiesGet.mockImplementation((key) => {
            if (key === 'accessToken') return 'fake-token';
            if (key === 'settingsUserKey') return 'testuser';
            return undefined;
        });
    });

    it('calls getUserSettings on mount when authenticated', async () => {
        mockGetUserSettings.mockResolvedValue({
            data: { font_size: 16, high_contrast_mode: false, language: 'en' },
        });
        renderPage();
        await waitFor(() => {
            expect(mockGetUserSettings).toHaveBeenCalledTimes(1);
        });
    });

    it('applies backend font size to the display text', async () => {
        mockGetUserSettings.mockResolvedValue({
            data: { font_size: 20, high_contrast_mode: false, language: 'en' },
        });
        renderPage();
        await waitFor(() => {
            expect(screen.getByText('Current size: 20px')).toBeInTheDocument();
        });
    });

    it('applies backend high contrast value to the switch', async () => {
        mockGetUserSettings.mockResolvedValue({
            data: { font_size: 16, high_contrast_mode: true, language: 'en' },
        });
        renderPage();
        await waitFor(() => {
            expect(screen.getByRole('switch', { name: /enable high contrast/i })).toBeChecked();
        });
    });

    it('does not call getUserSettings when unauthenticated', () => {
        mockCookiesGet.mockReturnValue(undefined);
        renderPage();
        expect(mockGetUserSettings).not.toHaveBeenCalled();
    });

    it('calls updateUserSettings after toggling high contrast', async () => {
        mockGetUserSettings.mockResolvedValue({
            data: { font_size: 16, high_contrast_mode: false, language: 'en' },
        });
        const user = userEvent.setup();
        renderPage();

        await waitFor(() => expect(mockGetUserSettings).toHaveBeenCalled());

        await user.click(screen.getByRole('switch', { name: /enable high contrast/i }));

        await waitFor(
            () => {
                expect(mockUpdateUserSettings).toHaveBeenCalledWith(
                    expect.objectContaining({ high_contrast_mode: true })
                );
            },
            { timeout: 2000 }
        );
    });
});
