import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import ArchiveSession from '../pages/doctor/ArchiveSession/ArchiveSession.jsx';
import { getDoctorSessionRecord } from '../services/api.js';

const mockNavigate = vi.fn();
let mockParams = { queueEntryId: '201' };
let mockLocation = {
  state: {
    patientName: 'Jane Doe',
    patientUserId: 11,
  },
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockParams,
    useLocation: () => mockLocation,
  };
});

vi.mock('../services/api.js', () => ({
  getDoctorSessionRecord: vi.fn(),
}));

vi.mock('../pages/patient/Profile/PatientProfile.jsx', () => ({
  default: ({ patientIdOverride }) => (
    <div>Mock Patient Profile {patientIdOverride}</div>
  ),
}));

const sessionRecordPayload = {
  consultation: {
    vitals: {
      bloodPressureSystolic: 120,
      bloodPressureDiastolic: 80,
      heartRate: 72,
      respiratoryRate: 16,
      temperature: 36.8,
      oxygenSaturation: 98,
    },
    physicalExam: {
      general: 'Alert and oriented',
      heent: 'Normal',
      cardiovascular: 'Regular rate and rhythm',
      respiratory: 'Clear bilaterally',
      abdomen: 'Soft, non-tender',
      neuro: 'No focal deficits',
    },
    capacity: {
      assessment: 'Patient has decision-making capacity',
    },
    additionalNotes: 'Patient responding well to treatment',
  },
  diagnosis: {
    primaryDiagnosis: 'Migraine',
    differentialDiagnosis: 'Tension headache',
    clinicalImpression: 'Migraine without aura',
  },
  prescriptions: [
    {
      medicationName: 'Acetaminophen',
      dosage: '500mg',
      rxNumber: 'RX-100',
      instructions: 'Take one tablet twice daily',
    },
  ],
};

const renderArchiveSession = () =>
  render(
    <MantineProvider>
      <MemoryRouter>
        <ArchiveSession />
      </MemoryRouter>
    </MantineProvider>
  );

describe('ArchiveSession', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockParams = { queueEntryId: '201' };
    mockLocation = {
      state: {
        patientName: 'Jane Doe',
        patientUserId: 11,
      },
    };
    getDoctorSessionRecord.mockResolvedValue({ data: sessionRecordPayload });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads and renders archived session header and patient profile tab', async () => {
    renderArchiveSession();

    await waitFor(() => {
      expect(getDoctorSessionRecord).toHaveBeenCalledWith('201');
    });

    expect(await screen.findByText(/archived session 201 - jane doe/i)).toBeInTheDocument();
    expect(screen.getByText('Mock Patient Profile 11')).toBeInTheDocument();
  });

  it('renders session summary details when the summary tab is selected', async () => {
    renderArchiveSession();

    await screen.findByText(/archived session 201 - jane doe/i);

    fireEvent.click(screen.getByRole('tab', { name: /2. session summary/i }));

    expect(await screen.findByText('Consultation')).toBeInTheDocument();
    expect(screen.getByText('120 / 80 mmHg')).toBeInTheDocument();
    expect(screen.getByText('Patient has decision-making capacity')).toBeInTheDocument();
    expect(screen.getByText('Migraine')).toBeInTheDocument();
    expect(screen.getByText('Acetaminophen')).toBeInTheDocument();
    expect(screen.getByText('Take one tablet twice daily')).toBeInTheDocument();
  });

  it('shows missing patient profile message when patient id is not provided', async () => {
    mockLocation = {
      state: {
        patientName: 'Jane Doe',
      },
    };

    renderArchiveSession();

    await screen.findByText(/archived session 201 - jane doe/i);

    expect(
      screen.getByText(/unable to load the patient profile because no patient id was provided/i)
    ).toBeInTheDocument();
  });

  it('shows error state and navigates back to archive', async () => {
    getDoctorSessionRecord.mockRejectedValueOnce({
      response: { data: { detail: 'Failed to load archived session' } },
    });

    renderArchiveSession();

    expect(await screen.findByText('Failed to load archived session')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to archive/i }));

    expect(mockNavigate).toHaveBeenCalledWith('/doctor/archive');
  });
});