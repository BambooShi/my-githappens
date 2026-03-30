import { render, screen } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import VoiceAudioSettings from '../VoiceAudioSettings';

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
            <VoiceAudioSettings />
        </MantineProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    // Default: unauthenticated
    mockCookiesGet.mockReturnValue(undefined);
    mockGetUserSettings.mockResolvedValue({
        data: { noise_filtering: 60, transcription_mode: 'balanced' },
    });
    mockUpdateUserSettings.mockResolvedValue({ data: {} });
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('VoiceAudioSettings – rendering', () => {
    it('renders without crashing', () => {
        renderPage();
        expect(screen.getByText('Transcription Mode')).toBeInTheDocument();
    });

    it('renders the Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });

    it('renders the Voice-to-Text Language label', () => {
        renderPage();
        expect(screen.getByText('Voice-to-Text Language')).toBeInTheDocument();
    });

    it('renders background noise filtering section', () => {
        renderPage();
        expect(screen.getByText('Background Noise Filtering')).toBeInTheDocument();
    });

    it('renders the descriptive text for language', () => {
        renderPage();
        expect(screen.getByText('Voice-to-text is currently configured for English audio input.')).toBeInTheDocument();
    });

    it('shows mode options', () => {
        renderPage();
        expect(screen.getByRole('radio', { name: /fast/i })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /balanced/i })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /accurate/i })).toBeInTheDocument();
    });
});

describe('VoiceAudioSettings – coming soon', () => {
    it('renders the coming soon alert', () => {
        renderPage();
        expect(screen.getByText('Coming Soon')).toBeInTheDocument();
        expect(screen.getByText(/Voice transcription integration is coming soon/i)).toBeInTheDocument();
    });

    it('noise filtering slider is disabled', () => {
        renderPage();
        const slider = screen.getByRole('slider');
        expect(slider).toHaveAttribute('data-disabled', 'true');
    });

    it('transcription mode controls are all disabled', () => {
        renderPage();
        expect(screen.getByRole('radio', { name: /fast/i })).toBeDisabled();
        expect(screen.getByRole('radio', { name: /balanced/i })).toBeDisabled();
        expect(screen.getByRole('radio', { name: /accurate/i })).toBeDisabled();
    });
});

describe('VoiceAudioSettings – settings persistence', () => {
    it('does not call getUserSettings when voice settings are coming soon', async () => {
        mockCookiesGet.mockImplementation((key) => {
            if (key === 'accessToken') return 'fake-token';
            if (key === 'settingsUserKey') return 'testuser';
            return undefined;
        });
        renderPage();
        await waitFor(() => expect(screen.getByText('Coming Soon')).toBeInTheDocument());
        expect(mockGetUserSettings).not.toHaveBeenCalled();
    });

    it('uses localStorage fallback value for display text', async () => {
        localStorage.setItem('settings:anon:noiseFiltering', '80');
        renderPage();
        await waitFor(() => {
            expect(screen.getByText(/Current sensitivity:/i)).toBeInTheDocument();
            expect(screen.getByText(/80/)).toBeInTheDocument();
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
