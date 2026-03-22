import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Cookies from 'js-cookie';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/authentication/Login';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('js-cookie', () => ({
  default: {
    set: vi.fn(),
  },
}));

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );

describe('Login', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    //globalThis.setRole = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
    //delete globalThis.setRole;
  });

  it('renders login form elements', () => {
    renderLogin();

    expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
    expect(screen.getByText(/access your ai-powered medical hub/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/username/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('updates username and password inputs when typing', () => {
    const { container } = renderLogin();

    const usernameInput = screen.getByPlaceholderText(/username/i);
    const passwordInput = container.querySelector('input[type="password"]');

    expect(passwordInput).not.toBeNull();

    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });

    expect(usernameInput).toHaveValue('testuser');
    expect(passwordInput).toHaveValue('password123');
  });

  it('shows an alert for invalid credentials', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      json: async () => ({ detail: 'Invalid credentials' }),
    });

    const { container } = renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/username/i), {
      target: { value: 'wronguser' },
    });

    const passwordInput = container.querySelector('input[type="password"]');
    fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });

    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await screen.findByRole('button', { name: /log in/i });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/token/'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(alertSpy).toHaveBeenCalledWith('Invalid credentials');
  });

  it.each([
    ['nurse', '/nurse/dashboard'],
    ['doctor', '/doctor/dashboard'],
    ['patient', '/patient/dashboard'],
  ])('redirects %s user to %s after successful login', async (role, expectedPath) => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access: 'fake-token' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ role }),
      });

    const { container } = renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/username/i), {
      target: { value: 'validuser' },
    });

    const passwordInput = container.querySelector('input[type="password"]');
    fireEvent.change(passwordInput, { target: { value: 'validpass' } });

    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await screen.findByRole('button', { name: /log in/i });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('/token/'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/me/'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer fake-token',
        }),
      })
    );

    //expect(globalThis.setRole).toHaveBeenCalledWith(role);
    expect(Cookies.set).toHaveBeenCalledWith('userRole', role, { sameSite: 'Lax' });
    expect(Cookies.set).toHaveBeenCalledWith('accessToken', 'fake-token', {
      expires: 1,
      secure: true,
      sameSite: 'Lax',
    });
    expect(mockNavigate).toHaveBeenCalledWith(expectedPath);
  });
});
