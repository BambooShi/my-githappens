import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import App from '../App.jsx';

const { mockCookies } = vi.hoisted(() => ({
  mockCookies: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('js-cookie', () => ({
  default: mockCookies,
}));

vi.mock('../components/common/ProtectedRoute.jsx', () => ({
  default: () => <div data-testid="protected-route"><span>Protected</span></div>,
}));

vi.mock('../pages/Home', () => ({ Home: () => <div>Home Page</div> }));
vi.mock('../pages/authentication/Login.jsx', () => ({ default: () => <div>Login Page</div> }));
vi.mock('../pages/authentication/Register.jsx', () => ({ default: () => <div>Register Page</div> }));
vi.mock('../pages/authentication/ForgotPassword.jsx', () => ({ default: () => <div>Forgot Page</div> }));
vi.mock('../pages/authentication/ResetPasswordConfirm.jsx', () => ({ default: () => <div>Reset Page</div> }));
vi.mock('../layouts/SettingLayout/SettingLayout.jsx', () => ({ default: () => <div>Setting Layout</div> }));
vi.mock('../layouts/NurseLayout/NurseLayout.jsx', () => ({ default: () => <div>Nurse Layout</div> }));
vi.mock('../layouts/PatientLayout/PatientLayout.jsx', () => ({ default: () => <div>Patient Layout</div> }));
vi.mock('../layouts/DoctorLayout/DoctorLayout.jsx', () => ({ default: () => <div>Doctor Layout</div> }));

vi.mock('../pages/patient/Dashboard/Dashboard.jsx', () => ({ default: () => <div>Patient Dashboard</div> }));
vi.mock('../pages/patient/Profile/PatientProfile.jsx', () => ({ default: () => <div>Patient Profile</div> }));

vi.mock('../pages/nurse/Dashboard/Dashboard.jsx', () => ({ default: () => <div>Nurse Dashboard</div> }));
vi.mock('../pages/nurse/DailyQueue/DailyQueue.jsx', () => ({ default: () => <div>Nurse Daily Queue</div> }));
vi.mock('../pages/nurse/Patients/Patients.jsx', () => ({ default: () => <div>Nurse Patients</div> }));
vi.mock('../pages/nurse/VoiceScribe.jsx', () => ({ default: () => <div>Nurse Scribe</div> }));
vi.mock('../pages/nurse/Profile/NurseProfile.jsx', () => ({ default: () => <div>Nurse Profile</div> }));

vi.mock('../pages/doctor/Dashboard/Dashboard.jsx', () => ({ default: () => <div>Doctor Dashboard</div> }));
vi.mock('../pages/doctor/DailyQueue/DailyQueue.jsx', () => ({ default: () => <div>Doctor Daily Queue</div> }));
vi.mock('../pages/doctor/Availability/DoctorAvailability.jsx', () => ({ default: () => <div>Doctor Availability</div> }));
vi.mock('../pages/doctor/Patients/Patients.jsx', () => ({ default: () => <div>Doctor Patients</div> }));
vi.mock('../pages/doctor/VoiceScribe.jsx', () => ({ default: () => <div>Doctor Scribe</div> }));
vi.mock('../pages/doctor/Session/Session.jsx', () => ({ default: () => <div>Doctor Session</div> }));
vi.mock('../pages/doctor/Archive/Archive.jsx', () => ({ default: () => <div>Doctor Archive</div> }));
vi.mock('../pages/doctor/ArchiveSession/ArchiveSession.jsx', () => ({ default: () => <div>Doctor Archive Session</div> }));
vi.mock('../pages/doctor/Profile/DoctorProfile.jsx', () => ({ default: () => <div>Doctor Profile</div> }));

vi.mock('../pages/setting/Accessibility/AccessibilitySettings.jsx', () => ({ default: () => <div>Accessibility Settings</div> }));
vi.mock('../pages/setting/OCR/OCRSettings.jsx', () => ({ default: () => <div>OCR Settings</div> }));
vi.mock('../pages/setting/Voice/VoiceAudioSettings.jsx', () => ({ default: () => <div>Voice Settings</div> }));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('renders login route when no token is present', async () => {
    mockCookies.get.mockImplementation((key) => (key === 'accessToken' ? undefined : undefined));

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('clears auth cookies when token is invalid', async () => {
    mockCookies.get.mockImplementation((key) => {
      if (key === 'accessToken') return 'bad-token';
      if (key === 'userRole') return 'nurse';
      return undefined;
    });

    global.fetch.mockResolvedValue({ ok: false });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockCookies.remove).toHaveBeenCalledWith('accessToken');
    });
    expect(mockCookies.remove).toHaveBeenCalledWith('userRole');
  });

  it('syncs role cookie when auth endpoint returns role', async () => {
    mockCookies.get.mockImplementation((key) => {
      if (key === 'accessToken') return 'good-token';
      if (key === 'userRole') return 'patient';
      return undefined;
    });

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ role: 'doctor' }),
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockCookies.set).toHaveBeenCalledWith('userRole', 'doctor', { sameSite: 'Lax' });
    });
  });
});
