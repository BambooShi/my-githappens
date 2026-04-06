import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import { AppointmentCard, RecentNoteCard, StatusPill } from '../DashboardCards.jsx';

const { mockNavigate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('DashboardCards', () => {
  it('renders status labels for known and fallback statuses', () => {
    const { rerender } = render(
      <MantineProvider>
        <StatusPill status="urgent" />
      </MantineProvider>
    );

    expect(screen.getByText('URGENT')).toBeInTheDocument();

    rerender(
      <MantineProvider>
        <StatusPill status="something-else" />
      </MantineProvider>
    );

    expect(screen.getByText('FINALIZED')).toBeInTheDocument();
  });

  it('navigates to session and patient profile from appointment card', () => {
    const appointment = {
      id: 21,
      patient: 7,
      initials: 'JD',
      color: 'red',
      name: 'Jane Doe',
      waitTime: 'Urgent · 24m',
      status: 'urgent',
      urgent: true,
    };

    render(
      <MantineProvider>
        <AppointmentCard appointment={appointment} />
      </MantineProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /start session/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/doctor/sessions/21', {
      state: {
        patientUserId: 7,
        patientName: 'Jane Doe',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /view profile/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/doctor/patient-profile/7');
  });

  it('renders note card details', () => {
    const note = {
      name: 'Sarah Miller',
      time: '10:45 AM',
      snippet: 'Patient reports history of chronic migraines.',
      status: 'PENDING REVIEW',
    };

    render(
      <MantineProvider>
        <RecentNoteCard note={note} />
      </MantineProvider>
    );

    expect(screen.getByText('Sarah Miller')).toBeInTheDocument();
    expect(screen.getByText('10:45 AM')).toBeInTheDocument();
    expect(screen.getByText(/chronic migraines/i)).toBeInTheDocument();
    expect(screen.getByText('PENDING REVIEW')).toBeInTheDocument();
  });
});
