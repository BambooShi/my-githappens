import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import Register from '../pages/authentication/Register';

const mockNavigate = vi.fn();
const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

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

vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: mockUseAuth,
}));

const renderRegister = () =>
  render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );

const fillRequiredFields = ({
  username = 'janedoe',
  firstName = 'Jane',
  lastName = 'Doe',
  email = 'jane@example.com',
  password = 'Password123!',
} = {}) => {
  fireEvent.change(screen.getByPlaceholderText(/preferred username/i), {
    target: { value: username },
  });

  fireEvent.change(screen.getByPlaceholderText(/first name/i), {
    target: { value: firstName },
  });

  fireEvent.change(screen.getByPlaceholderText(/last name/i), {
    target: { value: lastName },
  });

  fireEvent.change(screen.getByPlaceholderText(/email@example.com/i), {
    target: { value: email },
  });

  fireEvent.change(screen.getByPlaceholderText(/create a strong password/i), {
    target: { value: password },
  });
};

describe('Register', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockUseAuth.mockReturnValue({ role: null, loading: false, refreshUser: vi.fn() });
    vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('registration page shows up', () => {
    renderRegister();

    expect(screen.getByText(/join oneclick-med scribe/i)).toBeInTheDocument();
    expect(screen.getByText(/select your role and create your account/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByText(/already have an account/i)).toBeInTheDocument();
  });

  it('successful registration navigates to login and shows success notification', async () => {
    globalThis.fetch.mockResolvedValue({ ok: true });

    renderRegister();
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    const [url, options] = globalThis.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);

    expect(url).toContain('/accounts/register/');
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(sentBody).toMatchObject({
      username: 'janedoe',
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      password: 'Password123!',
      role: 'patient',
    });

    expect(notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Registration successful!' })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('failed registration with improper inputs shows backend error', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    globalThis.fetch.mockResolvedValue({
      ok: false,
      json: async () => ({ username: ['This username is already taken.'] }),
    });

    renderRegister();
    fillRequiredFields({ username: 'existing_user' });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Registration failed: {"username":["This username is already taken."]}'
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('nurse-triggered registration forces patient role and redirects to patient profile', async () => {
    mockUseAuth.mockReturnValue({ role: 'nurse', loading: false, refreshUser: vi.fn() });
    globalThis.fetch.mockResolvedValue({ ok: true });

    renderRegister();

    expect(screen.getByText(/^patient$/i)).toBeInTheDocument();
    expect(screen.queryByText(/^doctor$/i)).not.toBeInTheDocument();

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    const [, options] = globalThis.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);

    expect(sentBody.role).toBe('patient');
    expect(mockNavigate).toHaveBeenCalledWith('/patient/profile');
  });

  it('updates selected role when a role card is clicked', async () => {
    globalThis.fetch.mockResolvedValue({ ok: true });

    renderRegister();

    fireEvent.click(screen.getByText(/^doctor$/i));
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    const [, options] = globalThis.fetch.mock.calls[0];
    const sentBody = JSON.parse(options.body);

    expect(sentBody.role).toBe('doctor');
  });

  it('shows generic error alert when network request fails', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    globalThis.fetch.mockRejectedValue(new Error('Network down'));

    renderRegister();
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('An error occurred. Please try again later.');
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(notifications.show).not.toHaveBeenCalled();
  });
});
