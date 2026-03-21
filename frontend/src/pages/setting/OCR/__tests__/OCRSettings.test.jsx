import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import OCRSettings from '../OCRSettings';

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
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('OCRSettings – rendering', () => {
    it('renders without crashing', () => {
        renderPage();
        expect(screen.getByText('Image Quality')).toBeInTheDocument();
    });

    it('renders the Overlay Extracted Text section', () => {
        renderPage();
        expect(screen.getByText('Overlay Extracted Text')).toBeInTheDocument();
    });

    it('renders the Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });
});

describe('OCRSettings – image quality control', () => {
    it('defaults to "High" quality', () => {
        renderPage();
        // SegmentedControl renders buttons; the active one should be "High"
        const highBtn = screen.getByRole('radio', { name: /high/i });
        expect(highBtn).toBeChecked();
    });

    it('switches to "Low" when that option is clicked', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(screen.getByRole('radio', { name: /low/i }));
        expect(screen.getByRole('radio', { name: /low/i })).toBeChecked();
    });
});

describe('OCRSettings – overlay switch', () => {
    it('starts with overlay toggle off', () => {
        renderPage();
        const switchEl = screen.getByRole('switch');
        expect(switchEl).not.toBeChecked();
    });

    it('turns on overlay when switch is clicked', async () => {
        const user = userEvent.setup();
        renderPage();

        const switchEl = screen.getByRole('switch');
        await user.click(switchEl);
        expect(switchEl).toBeChecked();
    });

    it('label changes to "Overlay on image" when enabled', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(screen.getByRole('switch'));
        expect(screen.getByText('Overlay on image')).toBeInTheDocument();
    });

    it('label shows "Show in separate box" when disabled', () => {
        renderPage();
        expect(screen.getByText('Show in separate box')).toBeInTheDocument();
    });
});

describe('OCRSettings – language select', () => {
    it('renders the OCR Language Detection label', () => {
        renderPage();
        expect(screen.getByText('OCR Language Detection')).toBeInTheDocument();
    });
});
