import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import NurseDashboard, {
  extractList,
  toRecentIntakeRow,
  getTopRecentIntakeRows,
} from './Dashboard.jsx';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../services', () => ({
  getNurseTodos: vi.fn(() => Promise.resolve({ data: [] })),
  createTodo: vi.fn(),
  toggleTodoComplete: vi.fn(),
  deleteTodo: vi.fn(),
}));

vi.mock('../../../services/queueService.js', () => ({
  getQueue: vi.fn(),
}));

import { getQueue } from '../../../services/queueService.js';

describe('Recent intake helpers', () => {
  it('extractList handles plain array and paginated payload', () => {
    expect(extractList([1, 2])).toEqual([1, 2]);
    expect(extractList({ results: [3, 4] })).toEqual([3, 4]);
    expect(extractList({})).toEqual([]);
    expect(extractList(null)).toEqual([]);
  });

  it('toRecentIntakeRow maps backend queue entry to row shape', () => {
    const row = toRecentIntakeRow({
      id: 99,
      patient_name: 'Jane Doe',
      status: 'in_triage',
      priority: 'high',
      check_in_time: '2026-03-14T10:00:00.000Z',
    });

    expect(row).toEqual({
      queueEntryId: 99,
      name: 'Jane Doe',
      status: 'in_triage',
      priority: 'high',
      checkInTime: '2026-03-14T10:00:00.000Z',
    });
  });

  it('getTopRecentIntakeRows returns newest-first top 3', () => {
    const entries = [
      { id: 1, patient_name: 'Old', check_in_time: '2026-03-14T08:00:00.000Z', status: 'checked_in', priority: 'low' },
      { id: 2, patient_name: 'Newest', check_in_time: '2026-03-14T10:30:00.000Z', status: 'in_triage', priority: 'critical' },
      { id: 3, patient_name: 'Mid', check_in_time: '2026-03-14T09:30:00.000Z', status: 'assigned', priority: 'medium' },
      { id: 4, patient_name: 'Second', check_in_time: '2026-03-14T10:00:00.000Z', status: 'pending_assignment', priority: 'high' },
    ];

    const rows = getTopRecentIntakeRows(entries, 3);
    expect(rows.map((r) => r.queueEntryId)).toEqual([2, 4, 3]);
    expect(rows).toHaveLength(3);
  });
});

describe('NurseDashboard recent intake table', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
  });

  it('renders top 3 recent rows and navigates with focusQueueEntryId on View click', async () => {
    getQueue.mockResolvedValueOnce({
      data: [
        { id: 10, patient_name: 'Patient A', check_in_time: '2026-03-14T10:00:00.000Z', status: 'checked_in', priority: 'medium' },
        { id: 11, patient_name: 'Patient B', check_in_time: '2026-03-14T10:05:00.000Z', status: 'in_triage', priority: 'high' },
        { id: 12, patient_name: 'Patient C', check_in_time: '2026-03-14T10:10:00.000Z', status: 'assigned', priority: 'critical' },
        { id: 13, patient_name: 'Patient D', check_in_time: '2026-03-14T10:15:00.000Z', status: 'pending_assignment', priority: 'low' },
      ],
    });

    render(
      <MantineProvider>
        <NurseDashboard />
      </MantineProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Patient D')).toBeInTheDocument();
      expect(screen.getByText('Patient C')).toBeInTheDocument();
      expect(screen.getByText('Patient B')).toBeInTheDocument();
    });

    expect(screen.queryByText('Patient A')).not.toBeInTheDocument();

    const viewButtons = screen.getAllByRole('button', { name: 'View' });
    await userEvent.click(viewButtons[0]);

    expect(mockNavigate).toHaveBeenCalledWith('/nurse/daily-queue', {
      state: { focusQueueEntryId: 13 },
    });
  });
});
