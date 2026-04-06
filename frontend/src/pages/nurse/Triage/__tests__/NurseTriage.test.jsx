import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import NurseTriage from '../NurseTriage.jsx';

const {
  mockGetTriageNote,
  mockUpsertTriageNote,
  mockFinalizeTriageNote,
  mockNotificationsShow,
} = vi.hoisted(() => ({
  mockGetTriageNote: vi.fn(),
  mockUpsertTriageNote: vi.fn(),
  mockFinalizeTriageNote: vi.fn(),
  mockNotificationsShow: vi.fn(),
}));

vi.mock('../../../../services/nurseService.js', () => ({
  getTriageNote: mockGetTriageNote,
  upsertTriageNote: mockUpsertTriageNote,
  finalizeTriageNote: mockFinalizeTriageNote,
}));

vi.mock('../../../../services/api.js', () => ({
  transcribeAudio: vi.fn(),
}));

vi.mock('@mantine/notifications', () => ({
  notifications: {
    show: mockNotificationsShow,
  },
}));

function renderPage() {
  return render(
    <MantineProvider>
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/nurse/triage/101',
            state: {
              patientName: 'Patient One',
              chiefComplaint: 'Chest pain',
            },
          },
        ]}
      >
        <Routes>
          <Route path="/nurse/triage/:queueEntryId" element={<NurseTriage />} />
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('NurseTriage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTriageNote.mockResolvedValue({
      data: {
        triage: {
          chiefComplaint: '',
          hpi: '',
          allergies: 'NKDA',
          currentMedications: '',
          additionalNotes: '',
        },
        vitals: {},
        acuityLevel: null,
        isFinalized: false,
      },
    });
    mockUpsertTriageNote.mockResolvedValue({ data: { isFinalized: false } });
    mockFinalizeTriageNote.mockResolvedValue({ data: { isFinalized: true } });
  });

  it('requires ESI acuity before saving triage', async () => {
    renderPage();

    await waitFor(() => {
      expect(mockGetTriageNote).toHaveBeenCalledWith('101');
    });

    fireEvent.click(screen.getByRole('tab', { name: /2\. review & complete/i }));
    fireEvent.click(screen.getByRole('button', { name: /save triage/i }));

    expect(mockUpsertTriageNote).not.toHaveBeenCalled();
    expect(mockNotificationsShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Missing Required Field',
        color: 'red',
      })
    );
  });

  it('requires ESI acuity before completing triage', async () => {
    renderPage();

    await waitFor(() => {
      expect(mockGetTriageNote).toHaveBeenCalledWith('101');
    });

    fireEvent.click(screen.getByRole('tab', { name: /2\. review & complete/i }));
    fireEvent.click(screen.getByRole('button', { name: /complete triage/i }));

    expect(mockUpsertTriageNote).not.toHaveBeenCalled();
    expect(mockFinalizeTriageNote).not.toHaveBeenCalled();
    expect(mockNotificationsShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Missing Required Field',
        color: 'red',
      })
    );
  });
});
