import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import LeftNavBar from '../LeftNavBar.jsx';

const IconStub = () => <span data-testid="icon-stub" />;

describe('LeftNavBar', () => {
  it('renders main navigation items', () => {
    const items = {
      main: [
        { to: '/nurse/dashboard', label: 'Dashboard', icon: IconStub },
        { to: '/nurse/patients', label: 'Patients', icon: IconStub },
      ],
    };

    render(
      <MantineProvider>
        <MemoryRouter initialEntries={['/nurse/dashboard']}>
          <LeftNavBar items={items} />
        </MemoryRouter>
      </MantineProvider>
    );

    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /patients/i })).toBeInTheDocument();
  });

  it('marks matching route as active', () => {
    const items = {
      main: [{ to: '/nurse/dashboard', label: 'Dashboard', icon: IconStub }],
    };

    render(
      <MantineProvider>
        <MemoryRouter initialEntries={['/nurse/dashboard']}>
          <LeftNavBar items={items} />
        </MemoryRouter>
      </MantineProvider>
    );

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveAttribute('aria-current', 'page');
  });

  it('renders footer action when provided', () => {
    const items = {
      main: [{ to: '/nurse/dashboard', label: 'Dashboard', icon: IconStub }],
      footer: {
        to: '/nurse/emergency',
        label: 'Emergency Intake',
        icon: IconStub,
        color: 'red',
      },
    };

    render(
      <MantineProvider>
        <MemoryRouter initialEntries={['/nurse/dashboard']}>
          <LeftNavBar items={items} />
        </MemoryRouter>
      </MantineProvider>
    );

    expect(screen.getByRole('link', { name: /emergency intake/i })).toBeInTheDocument();
  });
});
