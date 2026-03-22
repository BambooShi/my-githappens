import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import { ValidatedTextInput } from '../ValidatedTextInput.jsx';

function renderInput(props = {}) {
  return render(
    <MantineProvider>
      <ValidatedTextInput label="Task Description" {...props} />
    </MantineProvider>
  );
}

describe('ValidatedTextInput', () => {
  it('shows validate error on blur and clears on change', async () => {
    const handleChange = vi.fn();

    renderInput({
      value: '',
      onChange: handleChange,
      validate: (value) => (!value.trim() ? 'Task description is required.' : null),
    });

    const input = screen.getByLabelText(/task description/i);
    fireEvent.blur(input);

    expect(await screen.findByText('Task description is required.')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'Check vitals' } });
    expect(handleChange).toHaveBeenCalled();
    expect(screen.queryByText('Task description is required.')).not.toBeInTheDocument();
  });

  it('prefers external error over internal error', async () => {
    renderInput({
      value: '',
      error: 'Server-side error',
      validate: () => 'Client-side error',
    });

    const input = screen.getByLabelText(/task description/i);
    fireEvent.blur(input);

    expect(await screen.findByText('Server-side error')).toBeInTheDocument();
    expect(screen.queryByText('Client-side error')).not.toBeInTheDocument();
  });
});
