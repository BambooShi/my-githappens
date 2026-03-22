import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import { PastAppointmentCard } from '../AppointmentCards.jsx';

describe('PastAppointmentCard', () => {
  it('renders appointment summary content and action', () => {
    const appointment = {
      title: 'General Follow-up',
      date: '2026-03-10',
      doctor: 'Smith',
      room: 'A12',
    };

    render(
      <MantineProvider>
        <PastAppointmentCard appointment={appointment} />
      </MantineProvider>
    );

    expect(screen.getByText('General Follow-up')).toBeInTheDocument();
    expect(screen.getByText('2026-03-10')).toBeInTheDocument();
    expect(screen.getByText('Dr. Smith')).toBeInTheDocument();
    expect(screen.getByText('Room A12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /view appointment notes/i })).toBeInTheDocument();
  });
});
