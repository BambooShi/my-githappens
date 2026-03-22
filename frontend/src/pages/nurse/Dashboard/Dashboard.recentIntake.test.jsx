import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { within } from '@testing-library/react';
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
import { getNurseTodos, createTodo, toggleTodoComplete, deleteTodo } from '../../../services';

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

  it('toggles and deletes existing todo items', async () => {
    getNurseTodos.mockResolvedValueOnce({
      data: [
        {
          id: 9,
          task_description: 'Check vitals',
          note: 'Before noon',
          patient_name: 'Jane Doe',
          patient_room: '302',
          completed: false,
        },
      ],
    });
    getQueue.mockResolvedValueOnce({ data: [] });

    render(
      <MantineProvider>
        <NurseDashboard />
      </MantineProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Check vitals')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('checkbox'));
    expect(toggleTodoComplete).toHaveBeenCalledWith(9);

    await userEvent.click(screen.getByRole('button', { name: /delete task/i }));
    expect(deleteTodo).toHaveBeenCalledWith(9);
  });

  it('submits add-task form and sanitizes empty room to null', async () => {
    getNurseTodos.mockResolvedValueOnce({ data: [] });
    getQueue.mockResolvedValueOnce({ data: [] });
    createTodo.mockResolvedValueOnce({
      data: {
        id: 22,
        task_description: 'Prep discharge docs',
        note: 'Urgent',
        patient_name: 'Alex',
        patient_room: null,
        completed: false,
      },
    });

    render(
      <MantineProvider>
        <NurseDashboard />
      </MantineProvider>
    );

    const addTaskButtons = await screen.findAllByRole('button', { name: /^add task$/i });
    await userEvent.click(addTaskButtons[0]);

    const modal = await screen.findByRole('dialog');

    fireEvent.change(within(modal).getByLabelText(/task description/i), {
      target: { value: 'Prep discharge docs' },
    });
    fireEvent.change(within(modal).getByLabelText(/notes/i), {
      target: { value: 'Urgent' },
    });
    fireEvent.change(within(modal).getByLabelText(/patient name/i), {
      target: { value: 'Alex' },
    });

    await userEvent.click(within(modal).getByRole('button', { name: /^add task$/i }));

    await waitFor(() => {
      expect(createTodo).toHaveBeenCalledWith({
        task_description: 'Prep discharge docs',
        note: 'Urgent',
        patient_name: 'Alex',
        patient_room: null,
      });
    });
  });
});
