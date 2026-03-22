import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import ProtectedRoute from '../ProtectedRoute.jsx';

const { mockGet } = vi.hoisted(() => ({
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

describe('ProtectedRoute', () => {
  it('redirects to login when no token exists', () => {
    mockGet.mockImplementation((key) => {
      if (key === 'accessToken') return undefined;
      if (key === 'userRole') return 'doctor';
      return undefined;
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Navigate:/login')).toBeInTheDocument();
  });

  it('redirects to home when role is not allowed', () => {
    mockGet.mockImplementation((key) => {
      if (key === 'accessToken') return 'token';
      if (key === 'userRole') return 'patient';
      return undefined;
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Navigate:/')).toBeInTheDocument();
  });

  it('renders outlet when token and role are valid', () => {
    mockGet.mockImplementation((key) => {
      if (key === 'accessToken') return 'token';
      if (key === 'userRole') return 'doctor';
      return undefined;
    });

    render(<ProtectedRoute allowedRoles={['doctor']} />);

    expect(screen.getByText('Outlet Content')).toBeInTheDocument();
  });
});
