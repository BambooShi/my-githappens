import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notifications } from '@mantine/notifications';

import DoctorAvailability from '../DoctorAvailability';
import {
  getTodayAvailability,
  checkInDoctor,
  updateAvailability,
} from '../../../../services/doctorService';

vi.mock('../../../../services/doctorService', () => ({
  getTodayAvailability: vi.fn(),
  checkInDoctor: vi.fn(),
  updateAvailability: vi.fn(),
}));

vi.mock('@mantine/notifications', () => ({
  notifications: { show: vi.fn() },
}));

function renderPage() {
  return render(
    <MantineProvider>
      <DoctorAvailability />
    </MantineProvider>
  );
}

const todayRecord = {
  status: 'available',
  current_patients: 3,
  max_patients: 10,
  date: '2026-03-21',
  shift_start: '13:25:00',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('DoctorAvailability', () => {
  it('shows check-in button when today record is missing (404)', async () => {
    getTodayAvailability.mockRejectedValueOnce({ response: { status: 404 } });

    renderPage();

    expect(await screen.findByRole('button', { name: /check in for today/i })).toBeInTheDocument();
    expect(notifications.show).not.toHaveBeenCalled();
  });

  it('renders current status and load when today record exists', async () => {
    getTodayAvailability.mockResolvedValueOnce({ data: todayRecord });

    renderPage();

    expect(await screen.findByText('Current Status')).toBeInTheDocument();
    expect(screen.getAllByText('Available').length).toBeGreaterThan(0);
    expect(screen.getByText('3 / 10')).toBeInTheDocument();
    expect(screen.getByText(/checked in at/i)).toBeInTheDocument();
  });

  it('shows error notification on non-404 load failure', async () => {
    getTodayAvailability.mockRejectedValueOnce(new Error('network')); 

    renderPage();

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Error', color: 'red' })
      );
    });
  });

  it('checks in successfully and shows success notification', async () => {
    const user = userEvent.setup();
    getTodayAvailability.mockRejectedValueOnce({ response: { status: 404 } });
    checkInDoctor.mockResolvedValueOnce({ data: todayRecord });

    renderPage();

    await user.click(await screen.findByRole('button', { name: /check in for today/i }));

    expect(checkInDoctor).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Checked In', color: 'blue' })
      );
    });
  });

  it('updates status when a status tile is clicked', async () => {
    const user = userEvent.setup();
    getTodayAvailability.mockResolvedValueOnce({ data: todayRecord });
    updateAvailability.mockResolvedValueOnce({ data: { ...todayRecord, status: 'busy' } });

    renderPage();

    const busyButton = await screen.findByRole('button', { name: /set status to busy/i });
    await user.click(busyButton);

    expect(updateAvailability).toHaveBeenCalledWith({ status: 'busy' });
    await screen.findAllByText('Busy');
  });

  it('rolls back optimistic status and shows error on update failure', async () => {
    const user = userEvent.setup();
    getTodayAvailability.mockResolvedValueOnce({ data: todayRecord });
    updateAvailability.mockRejectedValueOnce(new Error('fail'));

    renderPage();

    const busyButton = await screen.findByRole('button', { name: /set status to busy/i });
    await user.click(busyButton);

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Update Failed', color: 'red' })
      );
    });
    expect(screen.getAllByText('Available').length).toBeGreaterThan(0);
  });
});
