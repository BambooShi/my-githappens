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
        expect(screen.getByText('Low-Light Enhancement')).toBeInTheDocument();
    });

    it('renders the Language section', () => {
        renderPage();
        expect(screen.getByText('Language')).toBeInTheDocument();
    });
});

describe('OCRSettings – toggles', () => {
    it('starts with low-light enhancement on', () => {
        renderPage();
        expect(screen.getByRole('switch', { name: 'Enhanced contrast enabled' })).toBeChecked();
    });

    it('updates low-light label when disabled', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(screen.getByRole('switch', { name: 'Enhanced contrast enabled' }));
        expect(screen.getByText('Standard processing')).toBeInTheDocument();
    });
});

describe('OCRSettings – language select', () => {
    it('renders the OCR Language Detection label', () => {
        renderPage();
        expect(screen.getByText('OCR Language Detection')).toBeInTheDocument();
    });
});
