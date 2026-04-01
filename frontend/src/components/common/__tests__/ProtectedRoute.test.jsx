import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const { mockUseAuth, mockGet } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
  mockGet: vi.fn(),
}));

vi.mock('js-cookie', () => ({
  default: {
    get: mockGet,
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Navigate: ({ to }) => <div>{`Navigate:${to}`}</div>,
    Outlet: () => <div>Outlet Content</div>,
  };
});

vi.mock('../../../contexts/AuthContext.jsx', () => ({
  useAuth: mockUseAuth,
}));

import ProtectedRoute from '../ProtectedRoute.jsx';

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReturnValue(undefined);
    mockUseAuth.mockReturnValue({
      role: null,
      loading: false,
      refreshUser: vi.fn(),
    });
  });

  it('redirects to login when no token exists', () => {
    mockUseAuth.mockReturnValue({
      role: null,
      loading: false,
      refreshUser: vi.fn(),
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Navigate:/login')).toBeInTheDocument();
  });

  it('redirects to home when role is not allowed', () => {
    mockGet.mockReturnValue('valid-token');
    mockUseAuth.mockReturnValue({
      role: 'patient',
      loading: false,
      refreshUser: vi.fn(),
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Navigate:/')).toBeInTheDocument();
  });

  it('renders outlet when token and role are valid', () => {
    mockGet.mockReturnValue('valid-token');
    mockUseAuth.mockReturnValue({
      role: 'doctor',
      loading: false,
      refreshUser: vi.fn(),
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Outlet Content')).toBeInTheDocument();
  });

  it('returns null when loading is true', () => {
    mockGet.mockReturnValue('valid-token');
    mockUseAuth.mockReturnValue({
      role: 'doctor',
      loading: true,
      refreshUser: vi.fn(),
    });

    const { container } = render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(container.firstChild).toBeNull();
  });

  it('allows multiple roles in allowedRoles array', () => {
    mockGet.mockReturnValue('valid-token');
    mockUseAuth.mockReturnValue({
      role: 'nurse',
      loading: false,
      refreshUser: vi.fn(),
    });

    render(<ProtectedRoute allowedRoles={['doctor', 'nurse']} />);

    expect(screen.getByText('Outlet Content')).toBeInTheDocument();
  });
});
