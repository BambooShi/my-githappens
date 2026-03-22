import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';

import DoctorLayout from '../DoctorLayout/DoctorLayout.jsx';
import NurseLayout from '../NurseLayout/NurseLayout.jsx';
import PatientLayout from '../PatientLayout/PatientLayout.jsx';

vi.mock('../../components/layout/TopBar/TopBar.jsx', () => ({
  default: ({ username, station, showSearch }) => (
    <div data-testid="mock-topbar">{`${username}|${station}|${showSearch ? 'search-on' : 'search-off'}`}</div>
  ),
}));

vi.mock('../../components/layout/LeftNavBar/LeftNavBar.jsx', () => ({
  default: ({ items }) => <div data-testid="mock-leftnav">{items.main.map((i) => i.label).join(',')}</div>,
}));

vi.mock('../../components/layout/PageContainer.jsx', () => ({
  default: ({ children }) => <div data-testid="mock-page-container">{children}</div>,
}));

vi.mock('../../hooks/useUserIdentity.js', () => ({
  useUserIdentity: () => ({
    displayName: 'Test User',
    subtitle: 'Test Unit',
  }),
}));

function renderWithRoute(path, element, routePath) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={routePath} element={element}>
            <Route index element={<div>Child Content</div>} />
            <Route path="*" element={<div>Child Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </MantineProvider>
  );
}

describe('Role layouts', () => {
  it('renders doctor layout with title on non-dashboard routes', () => {
    renderWithRoute('/doctor/daily-queue', <DoctorLayout />, '/doctor/*');
    expect(screen.getByTestId('mock-topbar')).toHaveTextContent('Test User|Test Unit');
    expect(screen.getByText('Daily Queue')).toBeInTheDocument();
  });

  it('does not render doctor page header on dashboard route', () => {
    renderWithRoute('/doctor/dashboard', <DoctorLayout />, '/doctor/*');
    expect(screen.queryByText('Doctor Dashboard')).not.toBeInTheDocument();
  });

  it('renders nurse layout and always shows title', () => {
    renderWithRoute('/nurse/patients', <NurseLayout />, '/nurse/*');
    expect(screen.getByText('Patients')).toBeInTheDocument();
    expect(screen.getByTestId('mock-topbar')).toHaveTextContent('search-on');
  });

  it('renders patient layout title and nav items', () => {
    renderWithRoute('/patient/messages', <PatientLayout />, '/patient/*');
    expect(screen.getByText('Messages')).toBeInTheDocument();
    expect(screen.getByTestId('mock-leftnav')).toHaveTextContent('Dashboard,Medical Records,Appointments,Messages');
  });
});
