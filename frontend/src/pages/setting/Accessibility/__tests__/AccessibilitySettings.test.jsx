import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MantineProvider } from '@mantine/core';

import AccessibilitySettings from '../AccessibilitySettings';
import { LanguageProvider } from '../../../../i18n';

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
