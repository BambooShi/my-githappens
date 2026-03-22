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
        expect(screen.getByText('Speech Rate')).toBeInTheDocument();
    });

    it('renders the Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });

    it('renders the Voice-to-Text Language label', () => {
        renderPage();
        expect(screen.getByText('Voice-to-Text Language')).toBeInTheDocument();
    });

    it('shows the initial speech rate as 1.0x', () => {
        renderPage();
        expect(screen.getByText('Current rate: 1.0x')).toBeInTheDocument();
    });

    it('renders the descriptive text for speech rate', () => {
        renderPage();
        expect(
            screen.getByText('Control how fast extracted text is read aloud.')
        ).toBeInTheDocument();
    });

    it('renders the descriptive text for language', () => {
        renderPage();
        expect(screen.getByText('Choose voice-to-text language.')).toBeInTheDocument();
    });
});
