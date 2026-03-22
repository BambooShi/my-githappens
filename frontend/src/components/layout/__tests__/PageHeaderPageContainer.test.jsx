import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import PageHeader from '../PageHeader.jsx';
import PageContainer from '../PageContainer.jsx';

describe('PageHeader', () => {
  it('renders title and subtitle', () => {
    render(
      <MantineProvider>
        <PageHeader title="Daily Queue" subtitle="Overview" />
      </MantineProvider>
    );

    expect(screen.getByRole('heading', { name: /daily queue/i })).toBeInTheDocument();
    expect(screen.getByText('Overview')).toBeInTheDocument();
  });

  it('renders right slot content', () => {
    render(
      <MantineProvider>
        <PageHeader title="Patients" rightSlot={<button>Action</button>} />
      </MantineProvider>
    );

    expect(screen.getByRole('button', { name: /action/i })).toBeInTheDocument();
  });

  it('omits subtitle when not provided', () => {
    render(
      <MantineProvider>
        <PageHeader title="Dashboard" />
      </MantineProvider>
    );

    expect(screen.queryByText('Overview')).not.toBeInTheDocument();
  });
});

describe('PageContainer', () => {
  it('renders children content', () => {
    render(
      <MantineProvider>
        <PageContainer>
          <div>Inner content</div>
        </PageContainer>
      </MantineProvider>
    );

    expect(screen.getByText('Inner content')).toBeInTheDocument();
  });
});
