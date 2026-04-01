import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import PatientProfilePage from '../PatientProfile.jsx';

const {
  mockUseAuth,
  mockSearchPatients,
  mockGetPatientProfile,
  mockCreatePatient,
  mockUpdatePatient,
  mockGetUserLoginStatus,
} = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
  mockSearchPatients: vi.fn(),
  mockGetPatientProfile: vi.fn(),
  mockCreatePatient: vi.fn(),
  mockUpdatePatient: vi.fn(),
  mockGetUserLoginStatus: vi.fn(),
}));

vi.mock('../../../../contexts/AuthContext.jsx', () => ({
  useAuth: mockUseAuth,
}));

vi.mock('../../../../services/patientService.js', () => ({
  searchPatients: mockSearchPatients,
  getPatientProfile: mockGetPatientProfile,
  createPatient: mockCreatePatient,
  updatePatient: mockUpdatePatient,
}));

vi.mock('../../../../services/api', () => ({
  getUserLoginStatus: mockGetUserLoginStatus,
}));

vi.mock('@mantine/notifications', () => ({
  notifications: { show: vi.fn() },
}));

function renderPage(initialEntries = ['/patient/profile']) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/patient/profile" element={<PatientProfilePage />} />
          <Route path="/patient/profile/:doc_patient_id" element={<PatientProfilePage />} />
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('PatientProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({ role: 'patient', loading: false, refreshUser: vi.fn() });
    mockGetUserLoginStatus.mockResolvedValue({
      data: {
        user_id: 42,
        first_name: 'Pat',
        last_name: 'Ient',
      },
    });
  });

  it('renders patient profile in read mode when profile exists', async () => {
    mockGetPatientProfile.mockResolvedValue({
      data: {
        first_name: 'Pat',
        last_name: 'Ient',
        medical_record_number: 'MRN100',
        gender: 'male',
      },
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /your medical profile/i })).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue('Pat')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Ient')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit profile/i })).toBeInTheDocument();
  });

  it('enters create mode when patient profile is missing', async () => {
    mockGetPatientProfile.mockRejectedValue({ response: { status: 404 } });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create patient profile/i })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /create profile/i })).toBeInTheDocument();
  });

  it('submits create profile payload when filling missing patient profile', async () => {
    mockGetPatientProfile.mockRejectedValue({ response: { status: 404 } });
    mockCreatePatient.mockResolvedValue({ data: {} });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create patient profile/i })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/date of birth/i), {
      target: { value: '1990-01-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create profile/i }));

    await waitFor(() => {
      expect(mockCreatePatient).toHaveBeenCalledWith(expect.objectContaining({
        user: 42,
        first_name: 'Pat',
        last_name: 'Ient',
      }));
    });
  });

  it('shows nurse search flow and allows selecting a patient without profile', async () => {
    mockUseAuth.mockReturnValue({ role: 'nurse', loading: false, refreshUser: vi.fn() });
    mockSearchPatients.mockResolvedValue({
      data: {
        results: [
          {
            id: 7,
            user: 7,
            patient_name: 'John Doe',
            patient_username: 'jdoe',
            medical_record_number: 'MRN200',
            has_profile: false,
          },
        ],
      },
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/step 1: locate patient account/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/enter patient username, fullname, or mrn/i), {
      target: { value: 'jdoe' },
    });

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('John Doe'));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create patient profile/i })).toBeInTheDocument();
    });
  });

});
