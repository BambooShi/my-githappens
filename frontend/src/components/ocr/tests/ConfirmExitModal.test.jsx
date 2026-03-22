import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

import ConfirmExitModal from '../ConfirmExitModal.jsx';

describe('ConfirmExitModal', () => {
  it('renders modal copy when open', () => {
    render(
      <MantineProvider>
        <ConfirmExitModal
          confirmCloseOpen={true}
          setConfirmCloseOpen={vi.fn()}
          setModalOpen={vi.fn()}
          setSubmitted={vi.fn()}
          setTouchedFields={vi.fn()}
        />
      </MantineProvider>
    );

    expect(screen.getByText(/discard changes\?/i)).toBeInTheDocument();
    expect(screen.getByText(/all scanned data and edits will be lost/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /yes, exit/i })).toBeInTheDocument();
  });

  it('invokes reset callbacks when confirming exit', () => {
    const setConfirmCloseOpen = vi.fn();
    const setModalOpen = vi.fn();
    const setSubmitted = vi.fn();
    const setTouchedFields = vi.fn();

    render(
      <MantineProvider>
        <ConfirmExitModal
          confirmCloseOpen={true}
          setConfirmCloseOpen={setConfirmCloseOpen}
          setModalOpen={setModalOpen}
          setSubmitted={setSubmitted}
          setTouchedFields={setTouchedFields}
        />
      </MantineProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /yes, exit/i }));

    expect(setConfirmCloseOpen).toHaveBeenCalledWith(false);
    expect(setModalOpen).toHaveBeenCalledWith(false);
    expect(setSubmitted).toHaveBeenCalledWith(false);
    expect(setTouchedFields).toHaveBeenCalledWith({});
  });
});
