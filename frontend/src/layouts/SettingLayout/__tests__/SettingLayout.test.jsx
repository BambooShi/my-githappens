import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import SettingLayout from '../SettingLayout.jsx';

vi.mock('../../../components/layout/TopBar/TopBar.jsx', () => ({
  default: ({ username, station }) => <div>{`TopBar:${username}|${station}`}</div>,
}));

vi.mock('../../../components/layout/LeftNavBar/LeftNavBar.jsx', () => ({
  default: () => <div>Setting Nav</div>,
}));

vi.mock('../../../components/layout/PageHeader.jsx', () => ({
  default: ({ title }) => <h1>{title}</h1>,
}));

vi.mock('../../../components/layout/PageContainer.jsx', () => ({
  default: ({ children }) => <div>{children}</div>,
}));

vi.mock('../../../hooks/useUserIdentity.js', () => ({
  useUserIdentity: () => ({
    displayName: 'Test User',
    subtitle: 'Test Unit',
  }),
}));

function renderLayout(path, outlet = <div>Outlet Content</div>) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/setting" element={<SettingLayout />}>
            <Route path="accessibility" element={outlet} />
            <Route path="ocr" element={outlet} />
            <Route path="voice" element={outlet} />
          </Route>
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('SettingLayout', () => {
  it('renders OCR page title and identity in top bar', () => {
    renderLayout('/setting/ocr');

    expect(screen.getByRole('heading', { name: /scanning & ocr settings/i })).toBeInTheDocument();
    expect(screen.getByText('TopBar:Test User|Test Unit')).toBeInTheDocument();
    expect(screen.getByText('Setting Nav')).toBeInTheDocument();
  });

  it('renders voice title for voice route', () => {
    renderLayout('/setting/voice');

    expect(screen.getByRole('heading', { name: /voice & audio settings/i })).toBeInTheDocument();
  });
});
