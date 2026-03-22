import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import { DocumentCard } from '../DocumentCards.jsx';

describe('DocumentCard', () => {
  it('renders title, lines and action button when action is provided', () => {
    const doc = {
      title: 'Lab Report',
      lines: ['CBC Normal', 'No abnormalities'],
      actionText: 'Download PDF',
    };

    render(
      <MantineProvider>
        <DocumentCard doc={doc} />
      </MantineProvider>
    );

    expect(screen.getByText('Lab Report')).toBeInTheDocument();
    expect(screen.getByText('CBC Normal')).toBeInTheDocument();
    expect(screen.getByText('No abnormalities')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download pdf/i })).toBeInTheDocument();
  });

  it('omits action button when action text is missing', () => {
    const doc = {
      title: 'Discharge Summary',
      lines: ['Stable condition'],
    };

    render(
      <MantineProvider>
        <DocumentCard doc={doc} />
      </MantineProvider>
    );

    expect(screen.getByText('Discharge Summary')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
