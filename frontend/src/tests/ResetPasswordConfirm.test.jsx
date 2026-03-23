import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ResetPasswordConfirm from '../pages/authentication/ResetPasswordConfirm';
import { notifications } from '@mantine/notifications';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@mantine/notifications', () => ({
  notifications: {
    show: vi.fn(),
  },
}));

const renderResetPasswordConfirm = (initialPath = '/reset-password/uid123/token456') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/reset-password/:uid/:token"
          element={<ResetPasswordConfirm />}
        />
      </Routes>
    </MemoryRouter>
  );

describe('ResetPasswordConfirm', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders reset password form elements', () => {
    const { container } = renderResetPasswordConfirm();
    const passwordInputs = container.querySelectorAll('input[type="password"]');

    expect(screen.getByText(/create new password/i)).toBeInTheDocument();
    expect(screen.getByText(/enter a strong password to secure your account/i)).toBeInTheDocument();
    expect(passwordInputs).toHaveLength(2);
    expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument();
  });

  it('shows alert when passwords do not match and does not call fetch', async () => {
    const { container } = renderResetPasswordConfirm();
    const passwordInputs = container.querySelectorAll('input[type="password"]');

    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password123!' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Different123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Error',
          message: 'Passwords do not match!',
        })
      );
    });

    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('submits new password and navigates to login when request succeeds', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
    });

    const { container } = renderResetPasswordConfirm('/reset-password/someUid/someToken');
    const passwordInputs = container.querySelectorAll('input[type="password"]');

    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password123!' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/password-reset-confirm/someUid/someToken/'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'Password123!' }),
      })
    );

    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Success',
        message: 'Password successfully updated! You can now log in.',
      })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('shows backend error alert when request fails', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'The reset link is invalid or has expired.' }),
    });

    const { container } = renderResetPasswordConfirm();
    const passwordInputs = container.querySelectorAll('input[type="password"]');

    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password123!' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Error',
          message: 'The reset link is invalid or has expired.',
        })
      );
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('shows network error alert when fetch throws', async () => {
    globalThis.fetch.mockRejectedValue(new Error('Network down'));

    const { container } = renderResetPasswordConfirm();
    const passwordInputs = container.querySelectorAll('input[type="password"]');

    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password123!' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Error',
          message: 'Network error. Please try again later.',
        })
      );
    });
  });
});