import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCreateRoot, mockRender } = vi.hoisted(() => ({
  mockRender: vi.fn(),
  mockCreateRoot: vi.fn(() => ({ render: mockRender })),
}));

vi.mock('react-dom/client', () => ({
  createRoot: mockCreateRoot,
}));

vi.mock('../App.jsx', () => ({
  default: () => null,
}));

describe('main entrypoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('creates root and renders app tree', async () => {
    await import('../main.jsx');

    expect(mockCreateRoot).toHaveBeenCalledWith(document.getElementById('root'));
    expect(mockRender).toHaveBeenCalledTimes(1);
  });
});
