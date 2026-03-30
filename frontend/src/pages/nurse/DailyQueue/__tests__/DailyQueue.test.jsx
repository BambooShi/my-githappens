import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notifications } from '@mantine/notifications';

import DailyQueue from '../DailyQueue';
import { searchPatients } from '../../../../services/patientService';
import {
  addPatientTag,
  assignToDoctor,
  checkInPatient,
  getQueue,
  updatePatientTag,
  updateQueueEntry,
} from '../../../../services/queueService';
import { getAllDoctorAvailability } from '../../../../services/doctorService';

vi.mock('../../../../services/patientService', () => ({
  searchPatients: vi.fn(),
}));

vi.mock('../../../../services/queueService', () => ({
  addPatientTag: vi.fn(),
  assignToDoctor: vi.fn(),
  getPatientTags: vi.fn(),
  getQueue: vi.fn(),
  checkInPatient: vi.fn(),
  updatePatientTag: vi.fn(),
  updateQueueEntry: vi.fn(),
}));

vi.mock('../../../../services/doctorService', () => ({
  getAllDoctorAvailability: vi.fn(),
}));

vi.mock('@mantine/notifications', () => ({
  notifications: { show: vi.fn() },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <MantineProvider>
        <DailyQueue />
      </MantineProvider>
    </MemoryRouter>
  );
}

const queueEntry = {
  id: 101,
  patient: 77,
  patient_name: 'Patient One',
  patient_username: 'patient.one',
  chief_complaint: 'Chest pain',
  status: 'pending_assignment',
  priority: 'high',
  assigned_doctor: null,
  assigned_doctor_name: null,
  check_in_time: '2026-03-21T13:00:00Z',
  triage_notes: '',
  tags: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  searchPatients.mockResolvedValue({ data: [] });
  addPatientTag.mockResolvedValue({ data: {} });
  checkInPatient.mockResolvedValue({ data: {} });
  updatePatientTag.mockResolvedValue({ data: {} });
  updateQueueEntry.mockResolvedValue({ data: {} });
});

describe('DailyQueue', () => {
  it('loads queue and renders patient card', async () => {
    getQueue.mockResolvedValueOnce({ data: [queueEntry] });
    getAllDoctorAvailability.mockResolvedValueOnce({ data: [] });

    renderPage();

    expect(await screen.findByText('Patient One')).toBeInTheDocument();
    expect(getQueue).toHaveBeenCalledTimes(1);
    expect(getAllDoctorAvailability).toHaveBeenCalledTimes(1);
  });

  it('shows doctor options with status reason and load info', async () => {
    const user = userEvent.setup();
    getQueue.mockResolvedValueOnce({ data: [queueEntry] });
    getAllDoctorAvailability.mockResolvedValueOnce({
      data: [
        {
          doctor: 10,
          doctor_name: 'Doc Available',
          status: 'available',
          current_patients: 2,
          max_patients: 10,
          is_available: true,
        },
        {
          doctor: 11,
          doctor_name: 'Doc Busy',
          status: 'busy',
          current_patients: 10,
          max_patients: 10,
          is_available: false,
        },
      ],
    });

    renderPage();

    const selectInput = await screen.findByPlaceholderText('Search & Select Doctor...');
    await user.click(selectInput);

    expect(await screen.findByText('Doc Available (2/10)')).toBeInTheDocument();
    expect(await screen.findByText('Doc Busy (10/10)')).toBeInTheDocument();
    expect(await screen.findByText('Full load')).toBeInTheDocument();
  });

  it('assigns selected available doctor', async () => {
    const user = userEvent.setup();
    getQueue
      .mockResolvedValueOnce({ data: [queueEntry] })
      .mockResolvedValueOnce({ data: [queueEntry] });
    getAllDoctorAvailability
      .mockResolvedValueOnce({
        data: [
          {
            doctor: 10,
            doctor_name: 'Doc Available',
            status: 'available',
            current_patients: 2,
            max_patients: 10,
            is_available: true,
          },
        ],
      })
      .mockResolvedValueOnce({ data: [] });
    assignToDoctor.mockResolvedValueOnce({ data: {} });

    renderPage();

    const selectInput = await screen.findByPlaceholderText('Search & Select Doctor...');
    await user.click(selectInput);
    await user.click(await screen.findByText('Doc Available (2/10)'));

    await waitFor(() => {
      expect(assignToDoctor).toHaveBeenCalledWith(101, { assigned_doctor: 10 });
    });
  });

  it('disables doctor assignment selector for checked-in patients', async () => {
    getQueue.mockResolvedValueOnce({ data: [{ ...queueEntry, status: 'checked_in' }] });
    getAllDoctorAvailability.mockResolvedValueOnce({ data: [] });

    renderPage();

    const selectInput = await screen.findByPlaceholderText('Search & Select Doctor...');
    expect(selectInput).toBeDisabled();
  });

  it('disables doctor assignment selector for in-triage patients', async () => {
    getQueue.mockResolvedValueOnce({ data: [{ ...queueEntry, status: 'in_triage' }] });
    getAllDoctorAvailability.mockResolvedValueOnce({ data: [] });

    renderPage();

    const selectInput = await screen.findByPlaceholderText('Search & Select Doctor...');
    expect(selectInput).toBeDisabled();
  });

  it('shows notification when doctor availability request fails', async () => {
    getQueue.mockResolvedValueOnce({ data: [queueEntry] });
    getAllDoctorAvailability.mockRejectedValueOnce(new Error('network'));

    renderPage();

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Error Loading Doctors', color: 'red' })
      );
    });
  });
});
