import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import DoctorSession from '../Session.jsx';

const {
  mockNavigate,
  mockGetDoctorSessionRecord,
  mockUpsertDoctorSessionRecord,
  mockFinalizeDoctorSessionRecord,
  mockTranscribeAudio,
  mockGetTriageNote,
} = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockGetDoctorSessionRecord: vi.fn(),
  mockUpsertDoctorSessionRecord: vi.fn(),
  mockFinalizeDoctorSessionRecord: vi.fn(),
  mockTranscribeAudio: vi.fn(),
  mockGetTriageNote: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../../services/api.js', () => ({
  getDoctorSessionRecord: mockGetDoctorSessionRecord,
  upsertDoctorSessionRecord: mockUpsertDoctorSessionRecord,
  finalizeDoctorSessionRecord: mockFinalizeDoctorSessionRecord,
  transcribeAudio: mockTranscribeAudio,
}));

vi.mock('../../../../services/nurseService.js', () => ({
  getTriageNote: mockGetTriageNote,
}));

vi.mock('../../../patient/Profile/PatientProfile.jsx', () => ({
  default: () => <div>Mocked Patient Profile</div>,
}));

function renderSession() {
  return render(
    <MantineProvider>
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/doctor/sessions/5',
            state: { patientName: 'Jane Doe', patientUserId: 88 },
          },
        ]}
      >
        <Routes>
          <Route path="/doctor/sessions/:queueEntryId" element={<DoctorSession />} />
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

function renderSessionWithoutPatientUserId() {
  return render(
    <MantineProvider>
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/doctor/sessions/5',
            state: { patientName: 'Jane Doe' },
          },
        ]}
      >
        <Routes>
          <Route path="/doctor/sessions/:queueEntryId" element={<DoctorSession />} />
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('DoctorSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDoctorSessionRecord.mockResolvedValue({
      data: {
        consultation: {
          vitals: {
            bloodPressureSystolic: 120,
            bloodPressureDiastolic: 80,
          },
          physicalExam: {},
          capacity: {},
          additionalNotes: '',
        },
        diagnosis: {
          primaryDiagnosis: 'Test diagnosis',
          differentialDiagnosis: '',
          clinicalImpression: '',
        },
        isFinalized: false,
      },
    });
    mockUpsertDoctorSessionRecord.mockResolvedValue({ data: { isFinalized: false } });
    mockFinalizeDoctorSessionRecord.mockResolvedValue({ data: { isFinalized: true } });
    mockGetTriageNote.mockResolvedValue({
      data: {
        triage: {
          chiefComplaint: 'Chest pain',
          hpi: 'Started 2 hours ago',
          allergies: 'NKDA',
          currentMedications: '',
          additionalNotes: '',
        },
        vitals: {
          temperature: 37.1,
          heartRate: 92,
          respiratoryRate: 20,
          systolicBp: 130,
          diastolicBp: 84,
          spo2: 97,
        },
        acuityLevel: 2,
        isFinalized: true,
      },
    });
  });

  it('renders session header and profile tab content', async () => {
    renderSession();

    await waitFor(() => {
      expect(screen.getByText(/queue entry 5 - jane doe/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/mocked patient profile/i)).toBeInTheDocument();
  });

  it('saves and finalizes session from finish tab', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /5\. finish session/i }));

    fireEvent.click(screen.getByRole('button', { name: /save session/i }));
    await waitFor(() => {
      expect(mockUpsertDoctorSessionRecord).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /discharge patient/i }));
    await waitFor(() => {
      expect(mockFinalizeDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    expect(mockNavigate).toHaveBeenCalledWith('/doctor/daily-queue', {
      state: { dischargeSuccessMessage: 'Patient Discharged Successfully.' },
    });
  });

  it('shows missing patient profile message when patient id is absent', async () => {
    renderSessionWithoutPatientUserId();

    await waitFor(() => {
      expect(screen.getByText(/unable to load the patient profile because no patient id was provided/i)).toBeInTheDocument();
    });
  });

  it('shows save error when save action fails', async () => {
    mockUpsertDoctorSessionRecord.mockRejectedValue({
      response: { data: { detail: 'Unable to save now.' } },
    });

    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /5\. finish session/i }));
    fireEvent.click(screen.getByRole('button', { name: /save session/i }));

    await waitFor(() => {
      expect(screen.getByText(/unable to save now\./i)).toBeInTheDocument();
    });
  });

  it('adds and removes a prescription entry from diagnose tab', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /4\. diagnose/i }));
    fireEvent.click(screen.getByRole('button', { name: /\+ add prescription/i }));

    expect(screen.getAllByText(/prescription 1/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /remove prescription/i }));
    expect(screen.queryByText(/prescription 1/i)).not.toBeInTheDocument();
  });

  it('shows microphone access error when voice scribe cannot start', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /3\. consultation/i }));
    fireEvent.click(screen.getByRole('button', { name: /start voice scribe for general/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/unable to access microphone/i).length).toBeGreaterThan(0);
    });
  });

  it('propagates consultation and diagnosis edits into finish summary and save payload', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /3\. consultation/i }));

    fireEvent.change(screen.getByPlaceholderText(/alert, oriented, no acute distress/i), {
      target: { value: 'General exam normal' },
    });
    fireEvent.change(screen.getByPlaceholderText(/add any other clinically relevant observations/i), {
      target: { value: 'Follow-up in one week' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /4\. diagnose/i }));
    fireEvent.change(screen.getByPlaceholderText(/acute viral upper respiratory infection/i), {
      target: { value: 'Acute viral syndrome' },
    });
    fireEvent.click(screen.getByRole('button', { name: /\+ add prescription/i }));
    fireEvent.change(screen.getByPlaceholderText(/amoxicillin/i), {
      target: { value: 'Ibuprofen' },
    });
    fireEvent.change(screen.getByPlaceholderText(/500 mg po bid x 7 days/i), {
      target: { value: '200 mg BID' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /5\. finish session/i }));

    expect(screen.getAllByText(/general exam normal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/follow-up in one week/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/acute viral syndrome/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ibuprofen/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /save session/i }));

    await waitFor(() => {
      expect(mockUpsertDoctorSessionRecord).toHaveBeenCalledWith(
        '5',
        expect.objectContaining({
          consultation: expect.objectContaining({
            additionalNotes: 'Follow-up in one week',
            physicalExam: expect.objectContaining({ general: 'General exam normal' }),
          }),
          diagnosis: expect.objectContaining({
            primaryDiagnosis: 'Acute viral syndrome',
          }),
        })
      );
    });
  });

  it('shows numeric validation message for invalid vital key input', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetDoctorSessionRecord).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /3\. consultation/i }));

    const systolicInput = screen.getByLabelText(/blood pressure \(systolic\)/i);
    fireEvent.keyDown(systolicInput, { key: 'a' });

    expect(screen.getByText(/entry must be numeric\./i)).toBeInTheDocument();
  });

  it('renders nurse triage tab in read-only mode with loaded data', async () => {
    renderSession();

    await waitFor(() => {
      expect(mockGetTriageNote).toHaveBeenCalledWith('5');
    });

    fireEvent.click(screen.getByRole('tab', { name: /2\. nurse triage/i }));

    expect(screen.getByText(/read-only nurse triage information/i)).toBeInTheDocument();
    expect(screen.getByText(/chest pain/i)).toBeInTheDocument();
    expect(screen.getByText(/started 2 hours ago/i)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});
