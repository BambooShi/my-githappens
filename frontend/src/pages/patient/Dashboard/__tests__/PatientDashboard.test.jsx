import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import PatientDashboard from '../Dashboard.jsx';

const {
  mockNavigate,
  mockGetUserLoginStatus,
  mockGetPatientProfileByUserId,
  mockTranscribeAudio,
  mockGetPatientArchivedSessions,
  mockCheckInPatient,
  mockGetQueue,
  mockGetPatientHistory,
} = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockGetUserLoginStatus: vi.fn(),
  mockGetPatientProfileByUserId: vi.fn(),
  mockTranscribeAudio: vi.fn(),
  mockGetPatientArchivedSessions: vi.fn(),
  mockCheckInPatient: vi.fn(),
  mockGetQueue: vi.fn(),
  mockGetPatientHistory: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../../services/api', () => ({
  getUserLoginStatus: mockGetUserLoginStatus,
  getPatientProfileByUserId: mockGetPatientProfileByUserId,
  transcribeAudio: mockTranscribeAudio,
  getPatientArchivedSessions: mockGetPatientArchivedSessions,
}));

vi.mock('../../../../services/queueService', () => ({
  checkInPatient: mockCheckInPatient,
  getQueue: mockGetQueue,
}));

vi.mock('../../../../services/patientService', () => ({
  getPatientHistory: mockGetPatientHistory,
}));

function renderDashboard() {
  return render(
    <MantineProvider>
      <MemoryRouter>
        <PatientDashboard />
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('PatientDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserLoginStatus.mockResolvedValue({ data: { user_id: 99 } });
    mockGetPatientProfileByUserId.mockResolvedValue({ data: { id: 99 } });
    mockGetPatientArchivedSessions.mockResolvedValue({ data: { results: [] } });
    mockGetQueue.mockResolvedValue({ data: [] });
    mockGetPatientHistory.mockResolvedValue({ data: [] });
  });

  it('renders check-in section with enabled check-in action', async () => {
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText(/patient check-in/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /check-in/i })).toBeEnabled();
    });

    expect(screen.getByRole('button', { name: /check-in/i })).toBeInTheDocument();
  });

  it('shows validation error when confirming check-in without reason', async () => {
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /check-in/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /check-in/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /confirm check-in/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /confirm check-in/i }));

    expect(screen.getByText(/reason for visit is required\./i)).toBeInTheDocument();
    expect(mockCheckInPatient).not.toHaveBeenCalled();
  });

  it('disables check-in when patient profile is missing', async () => {
    mockGetPatientProfileByUserId.mockRejectedValue({ response: { status: 404 } });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText(/you need to complete your patient profile before check-in is available/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /check-in/i })).toBeDisabled();
  });

  it('submits a successful check-in payload and closes modal', async () => {
    mockCheckInPatient.mockResolvedValue({ data: { id: 123 } });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /check-in/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /check-in/i }));

    const reasonInput = await screen.findByPlaceholderText(/headache, follow-up appointment, chest discomfort/i);
    fireEvent.change(reasonInput, { target: { value: 'Severe headache since morning' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm check-in/i }));

    await waitFor(() => {
      expect(mockCheckInPatient).toHaveBeenCalledWith({
        patient: 99,
        chief_complaint: 'Severe headache since morning',
        priority: 'medium',
      });
    });

    await waitFor(() => {
      expect(screen.queryByText(/check in for today/i)).not.toBeInTheDocument();
    });
  });

  it('renders history tab and selected visit summary details', async () => {
    mockGetPatientArchivedSessions.mockResolvedValue({
      data: {
        results: [
          {
            queueEntryId: 1,
            diagnosis: {
              primaryDiagnosis: 'First visit note',
            },
          },
          {
            queueEntryId: 2,
            diagnosis: {
              primaryDiagnosis: 'Second visit note',
            },
          },
        ],
      },
    });

    mockGetPatientHistory.mockResolvedValue({
      data: [
        {
          id: 1,
          visit_date: '2026-03-20',
          assigned_doctor_name: 'Smith',
          check_in_time: '2026-03-20T10:15:00.000Z',
          status: 'completed',
          status_display: 'Completed',
        },
        {
          id: 2,
          visit_date: '2026-03-21',
          assigned_doctor_name: 'Jones',
          check_in_time: '2026-03-21T11:20:00.000Z',
          status: 'completed',
          status_display: 'Completed',
        },
      ],
    });

    renderDashboard();

    fireEvent.click(await screen.findByRole('tab', { name: /history/i }));

    await waitFor(() => {
      expect(screen.getByText(/doctor summary notes/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue(/first visit note/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText(/dr\. jones/i));

    await waitFor(() => {
      expect(screen.getByDisplayValue(/second visit note/i)).toBeInTheDocument();
    });
  });
});
