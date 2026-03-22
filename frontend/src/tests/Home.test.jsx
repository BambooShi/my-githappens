import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { Home } from '../pages/Home.jsx';

const { mockNavigate, mockCookies } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockCookies: { get: vi.fn() },
}));

vi.mock('js-cookie', () => ({
  default: mockCookies,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('redirects nurse users to nurse page', async () => {
    mockCookies.get.mockReturnValue('token');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ role: 'nurse' }),
    });

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/nurse');
    });
  });

  it('redirects to login when auth check fails', async () => {
    mockCookies.get.mockReturnValue('token');
    global.fetch.mockRejectedValue(new Error('network down'));

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });
});
