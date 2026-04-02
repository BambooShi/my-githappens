import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import TodoItem from '../TodoItem.jsx';

describe('TodoItem', () => {
  it('renders task details and room/patient metadata', () => {
    render(
      <MantineProvider>
        <TodoItem
          id={3}
          label="Check blood pressure"
          note="Before 10 AM"
          patientName="Jane Doe"
          patientRoom="302"
          done={false}
          onToggle={() => {}}
        />
      </MantineProvider>
    );

    expect(screen.getByText('Check blood pressure')).toBeInTheDocument();
    expect(screen.getByText('Room 302 – Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('Before 10 AM')).toBeInTheDocument();
  });

  it('calls toggle and delete callbacks with item id', () => {
    const onToggle = vi.fn();
    const onDelete = vi.fn();

    render(
      <MantineProvider>
        <TodoItem
          id={9}
          label="Discharge paperwork"
          note="Priority"
          done={true}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      </MantineProvider>
    );

    fireEvent.click(screen.getByRole('checkbox'));
    expect(onToggle).toHaveBeenCalledWith(9);

    fireEvent.click(screen.getByRole('button', { name: /delete task/i }));
    expect(onDelete).toHaveBeenCalledWith(9);
  });

  it('renders without room metadata or delete button when optional props are missing', () => {
    render(
      <MantineProvider>
        <TodoItem
          id={12}
          label="Take vitals"
          note="Morning rounds"
          done={false}
          onToggle={() => {}}
        />
      </MantineProvider>
    );

    expect(screen.getByText('Take vitals')).toBeInTheDocument();
    expect(screen.getByText('Morning rounds')).toBeInTheDocument();
    expect(screen.queryByLabelText(/delete task/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/room/i)).not.toBeInTheDocument();
  });
});
