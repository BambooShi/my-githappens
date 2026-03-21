import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ForgotPassword from '../pages/authentication/ForgotPassword';

const renderForgotPassword = () =>
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>
  );

describe('ForgotPassword', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders forgot password form elements', () => {
    renderForgotPassword();

    expect(screen.getByText(/reset password/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your email to receive a recovery link/i)).toBeInTheDocument();
    expect(screen.getByText(/email address/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/yourname@hospital.com/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument();
    expect(screen.getByText(/remember your password\?/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to login/i })).toBeInTheDocument();
  });

  it('updates email input when typing', () => {
    renderForgotPassword();

    const emailInput = screen.getByPlaceholderText(/yourname@hospital.com/i);
    fireEvent.change(emailInput, { target: { value: 'test@hospital.com' } });

    expect(emailInput).toHaveValue('test@hospital.com');
  });

  it('submits email and shows success message when request succeeds', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Reset email sent' }),
    });

    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText(/yourname@hospital.com/i), {
      target: { value: 'valid@hospital.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/password-reset/'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'valid@hospital.com' }),
      })
    );

    expect(
      screen.getByText(/check your inbox! if an account exists for valid@hospital.com, you will receive a link shortly\./i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /send reset link/i })).not.toBeInTheDocument();
  });

  it('shows backend error alert when request fails', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    globalThis.fetch.mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'User with this email not found.' }),
    });

    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText(/yourname@hospital.com/i), {
      target: { value: 'missing@hospital.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('User with this email not found.');
    });
  });

  it('shows network error alert when fetch throws', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    globalThis.fetch.mockRejectedValue(new Error('Network down'));

    renderForgotPassword();

    fireEvent.change(screen.getByPlaceholderText(/yourname@hospital.com/i), {
      target: { value: 'any@hospital.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Server connection failed. Check if Django is running.');
    });

    expect(consoleSpy).toHaveBeenCalled();
  });
});