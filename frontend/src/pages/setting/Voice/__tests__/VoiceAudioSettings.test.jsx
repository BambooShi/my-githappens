import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import VoiceAudioSettings from '../VoiceAudioSettings';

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
