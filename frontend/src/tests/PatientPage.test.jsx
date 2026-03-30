import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import NursePatients from '../pages/nurse/Patients/Patients.jsx';
import DoctorPatients from '../pages/doctor/Patients/Patients.jsx';
import { getPatientProfiles } from '../services/api.js';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../services/api.js', () => ({
  getPatientProfiles: vi.fn(),
}));

const patientPayload = [
  {
    id: 1,
    user: 101,
    patient_name: 'Jane Doe',
    patient_username: 'janedoe',
    date_of_birth: '1990-05-15',
    gender: 'female',
    height_cm: 165,
    weight_kg: 60,
  },
  {
    id: 2,
    user: 102,
    patient_name: 'John Smith',
    patient_username: 'johnsmith',
    date_of_birth: '1988-11-22',
    gender: 'male',
    height_cm: 180,
    weight_kg: 78,
  },
];

const formatDate = (dob) =>
  new Date(dob).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const renderPage = (Component) =>
  render(
    <MantineProvider>
      <MemoryRouter>
        <Component />
      </MemoryRouter>
    </MantineProvider>
  );

describe('Patient pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    getPatientProfiles.mockResolvedValue({ data: patientPayload });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('NursePatients', () => {
    it('loads and renders patient directory data including dob, height, and weight', async () => {
      renderPage(NursePatients);

      await waitFor(() => {
        expect(getPatientProfiles).toHaveBeenCalledTimes(1);
      });

      expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText(formatDate('1990-05-15'))).toBeInTheDocument();
      expect(screen.getByText('165 cm')).toBeInTheDocument();
      expect(screen.getByText('60 kg')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /register new patient/i })).toBeInTheDocument();
    });

    it('filters patients by search query', async () => {
      renderPage(NursePatients);

      await screen.findByText('Jane Doe');

      fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
        target: { value: 'john' },
      });

      expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
      expect(screen.getByText('John Smith')).toBeInTheDocument();
      expect(screen.getByText(/showing 1 to 1 of 1/i)).toBeInTheDocument();
    });

    it('navigates to register page from the register button', async () => {
      renderPage(NursePatients);

      await screen.findByText('Jane Doe');
      fireEvent.click(screen.getByRole('button', { name: /register new patient/i }));

      expect(mockNavigate).toHaveBeenCalledWith('/nurse/register');
    });

    it('navigates to patient profile when a patient row is clicked', async () => {
      renderPage(NursePatients);

      fireEvent.click(await screen.findByText('Jane Doe'));

      expect(mockNavigate).toHaveBeenCalledWith('/nurse/patient-profile/101', {
        state: {
          selectedPatientUserId: 101,
          selectedPatientName: 'Jane Doe',
        },
      });
    });
  });

  describe('DoctorPatients', () => {
    it('loads and renders patient directory data', async () => {
      renderPage(DoctorPatients);

      await waitFor(() => {
        expect(getPatientProfiles).toHaveBeenCalledTimes(1);
      });

      expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
      expect(screen.getByText('John Smith')).toBeInTheDocument();
      expect(screen.getByText(formatDate('1988-11-22'))).toBeInTheDocument();
      expect(screen.getByText('180 cm')).toBeInTheDocument();
      expect(screen.getByText('78 kg')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /register new patient/i })).not.toBeInTheDocument();
    });

    it('navigates to patient profile when a patient row is clicked', async () => {
      renderPage(DoctorPatients);

      fireEvent.click(await screen.findByText('John Smith'));

      expect(mockNavigate).toHaveBeenCalledWith('/doctor/patient-profile/102', {
        state: {
          selectedPatientUserId: 102,
          selectedPatientName: 'John Smith',
        },
      });
    });
  });
});
