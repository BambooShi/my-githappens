import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';
import Cookies from 'js-cookie';

vi.mock('js-cookie', () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

const TestComponent = () => {
  const { role, loading, refreshUser } = useAuth();
  return (
    <div>
      <div data-testid="role">{role || 'null'}</div>
      <div data-testid="loading">{loading ? 'loading' : 'ready'}</div>
      <button onClick={refreshUser} data-testid="refresh-btn">
        Refresh
      </button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('throws error when useAuth is used outside AuthProvider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<TestComponent />);
    }).toThrow('useAuth must be used within AuthProvider');

    consoleSpy.mockRestore();
  });

  it('initializes with loading=true and role=null', async () => {
    Cookies.get.mockReturnValue(undefined);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    });

    expect(screen.getByTestId('role')).toHaveTextContent('null');
  });

  it('fetches user role when token exists on mount', async () => {
    Cookies.get.mockReturnValue('valid-token');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ role: 'doctor', user_id: 1, username: 'testuser' }),
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    });

    expect(screen.getByTestId('role')).toHaveTextContent('doctor');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/me/'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer valid-token' },
      })
    );
  });

  it('clears role and removes token when /me/ returns 401', async () => {
    Cookies.get.mockReturnValue('invalid-token');
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    });

    expect(screen.getByTestId('role')).toHaveTextContent('null');
    expect(Cookies.remove).toHaveBeenCalledWith('accessToken');
  });

  it('refreshUser updates role when called', async () => {
    Cookies.get.mockReturnValue('valid-token');
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ role: 'patient' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ role: 'nurse' }),
      });

    const { rerender } = render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('role')).toHaveTextContent('patient');
    });

    // Simulate calling refreshUser
    const refreshBtn = screen.getByTestId('refresh-btn');
    refreshBtn.click();

    await waitFor(() => {
      expect(screen.getByTestId('role')).toHaveTextContent('nurse');
    });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('handles network errors gracefully', async () => {
    Cookies.get.mockReturnValue('valid-token');
    global.fetch.mockRejectedValue(new Error('Network error'));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    });

    expect(screen.getByTestId('role')).toHaveTextContent('null');
  });

  it('returns null from refreshUser when no token exists', async () => {
    Cookies.get.mockReturnValue(undefined);

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('ready');
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(screen.getByTestId('role')).toHaveTextContent('null');
  });
});
