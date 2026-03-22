import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import DoctorDashboard from '../Dashboard.jsx';

const {
  mockNavigate,
  mockGetCookie,
} = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockGetCookie: vi.fn(),
}));

vi.mock('js-cookie', () => ({
  default: {
    get: mockGetCookie,
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../../components/doctor/DashboardCards.jsx', () => ({
  AppointmentCard: ({ appointment }) => <div>{`Appointment:${appointment.name}`}</div>,
  RecentNoteCard: ({ note }) => <div>{`Note:${note.name}`}</div>,
}));

function renderDashboard() {
  return render(
    <MantineProvider>
      <MemoryRouter>
        <DoctorDashboard />
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('DoctorDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCookie.mockReturnValue('token-123');
    global.fetch = vi.fn();
  });

  it('loads doctor queue appointments and renders quick start section', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ role: 'doctor', user_id: 45 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ([
          {
            id: 1,
            patient: 99,
            patient_name: 'Jane Doe',
            urgent: true,
            wait_time_minutes: 30,
          },
        ]),
      });

    renderDashboard();

    expect(screen.getByText(/ready for your next patient/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Appointment:Jane Doe')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /new post-exam voice scribe/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/doctor/voice-scribe');
  });

  it('stops queue fetch when current user is not a doctor', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ role: 'nurse', user_id: 45 }),
    });

    renderDashboard();

    await waitFor(() => {
      expect(errorSpy).toHaveBeenCalledWith('User is not a doctor');
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
  });
});
