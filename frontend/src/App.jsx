import './App.css';
import '@mantine/core/styles.css';
import Cookies from 'js-cookie';
import '@mantine/notifications/styles.css';

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'
import { Notifications } from '@mantine/notifications';

import TopBar from './components/layout/TopBar/TopBar.jsx'
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import { Home } from './pages/Home'
// Patient pages
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
import PatientProfile from './pages/patient/Profile/PatientProfile.jsx';
import PatientLayout from './layouts/PatientLayout/PatientLayout.jsx'
// Nurse pages
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import DailyQueue from './pages/nurse/DailyQueue/DailyQueue.jsx'
import NurseTriage from './pages/nurse/Triage/NurseTriage.jsx';
import DoctorDailyQueue from './pages/doctor/DailyQueue/DailyQueue.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import NursePatients from './pages/nurse/Patients/Patients.jsx';
import PatientRecords from './pages/nurse/PatientRecords/PatientRecords.jsx';
import NurseVoiceScribePage from './pages/nurse/VoiceScribe.jsx';
// Doctor pages
import DoctorDashboard from './pages/doctor/Dashboard/Dashboard.jsx';
import DoctorLayout from './layouts/DoctorLayout/DoctorLayout.jsx';
import VoiceScribePage from './pages/doctor/VoiceScribe.jsx';
import DoctorPatients from './pages/doctor/Patients/Patients.jsx';
import DoctorSession from './pages/doctor/Session/Session.jsx';
import DoctorArchive from './pages/doctor/Archive/Archive.jsx';
import DoctorArchiveSession from './pages/doctor/ArchiveSession/ArchiveSession.jsx';
import DoctorAvailability from './pages/doctor/Availability/DoctorAvailability.jsx';
// Authentication pages
import Login from './pages/authentication/Login.jsx';
import Register from './pages/authentication/Register.jsx';
import ForgotPassword from './pages/authentication/ForgotPassword.jsx';
import ResetPasswordConfirm from './pages/authentication/ResetPasswordConfirm.jsx';
import SettingLayout from './layouts/SettingLayout/SettingLayout.jsx';
import NurseProfile from './pages/nurse/Profile/NurseProfile.jsx';
import DoctorProfile from './pages/doctor/Profile/DoctorProfile.jsx';
import AccessibilitySettings from './pages/setting/Accessibility/AccessibilitySettings.jsx';
import OCRSettings from './pages/setting/OCR/OCRSettings.jsx';
import VoiceAudioSettings from './pages/setting/Voice/VoiceAudioSettings.jsx';

function App() {
  const [role, setRole] = useState(null); 
  const [loading, setLoading] = useState(true);

  const getSettingStorageKey = (key) => {
    const settingsUserKey = Cookies.get('settingsUserKey') || 'anon';
    return `settings:${settingsUserKey}:${key}`;
  };

  const applyPersistedAccessibilityStyles = () => {
    const root = document.documentElement;

    const savedFontSize = Number(localStorage.getItem(getSettingStorageKey('fontSize')));
    if (!Number.isNaN(savedFontSize) && savedFontSize >= 14 && savedFontSize <= 22) {
      root.style.fontSize = `${savedFontSize}px`;
    } else {
      root.style.fontSize = '';
    }

    const savedHighContrast = localStorage.getItem(getSettingStorageKey('highContrast'));
    root.style.filter = savedHighContrast === 'true' ? 'contrast(1.2)' : '';
  };

  useEffect(() => {
    applyPersistedAccessibilityStyles();
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      const token = Cookies.get('accessToken');
      const savedRole = Cookies.get('userRole');

      if (!token) {
        setLoading(false);
        return;
      }

      if (savedRole) {
        setRole(savedRole);
      }

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/me/`, { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        
        if (res.ok) {
          const data = await res.json();
          setRole(data.role); 
          // Keep cookie in sync with backend
          Cookies.set('userRole', data.role, { sameSite: 'Lax' });
          Cookies.set('settingsUserKey', data.username || `${data.role || 'user'}-user`, { sameSite: 'Lax' });
          applyPersistedAccessibilityStyles();
        } else {
          // Token might be invalid/expired
          Cookies.remove('accessToken');
          Cookies.remove('userRole');
          Cookies.remove('settingsUserKey');
          setRole(null);
        }
      } catch (e) {
        console.error("Auth check failed", e);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  if (loading) return null;

  return (
    <MantineProvider 
        withGlobalStyles 
        withNormalizeCSS
        theme={{
            colorScheme: 'light',
            primaryColor: 'blue',
            fontFamily: 'Inter, sans-serif',
        }}
    >
        <Notifications position="top-right" zIndex={2077} />
        <Container size="lg" py="xl" sx={{ backgroundColor: '#f9f9f9' }}>
            <Stack spacing="lg">       {/* Arranges components vertically with large spacing */}
                {/* <TopBar user={user} loggedIn={loginstatus}></TopBar> */}

                <Routes>
                    {/* Authentication routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgotpassword" element={<ForgotPassword />} />
                    <Route path="/reset-password/:uid/:token" element={<ResetPasswordConfirm />} />

                    {/* Settings routes (accessible by all authenticated users) */}
                    <Route element={<ProtectedRoute allowedRoles={['nurse', 'patient', 'doctor']} />}>
                      <Route path="/setting" element={<SettingLayout />}>
                        {/* Default redirect: /setting -> /setting/accessibility */}
                        <Route index element={<Navigate to="accessibility" replace />} />
                        <Route path="accessibility" element={<AccessibilitySettings />} />
                        <Route path="ocr" element={<OCRSettings />} />
                        <Route path="voice" element={<VoiceAudioSettings />} />
                      </Route>
                    </Route>

                    {/*  Only be accessible by Nurse role  */}
                    <Route element={<ProtectedRoute allowedRoles={['nurse']} />}>
                      <Route path="/nurse" element={<NurseLayout />}>
                        {/* Default redirect: /nurse -> /nurse/dashboard */}
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<NurseDashboard />} />
                        <Route path="daily-queue" element={<DailyQueue />} />
                        <Route path="triage/:queueEntryId" element={<NurseTriage />} />
                        <Route path="patients" element={<NursePatients />} />
                        <Route path="register" element={<Register />} />
                        <Route path="patient-profile/:doc_patient_id" element={<PatientProfile />} />
                        <Route path="patient-profile" element={<PatientProfile />} />
                        <Route path="scribe-hub" element={<NurseVoiceScribePage />} />
                        <Route path="patient-records" element={<PatientRecords />}/>
                        <Route path="profile" element={<NurseProfile />} />
                      </Route>
                    </Route>
        
                    {/*  Only be accessible by Patient role  */}
                    {/* Patient routes — wrapped by PatientLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['patient', 'nurse', 'doctor']} />}>
                      <Route path="/patient" element={<PatientLayout />}>
                        {/* Default redirect: /patient -> /patient/dashboard */}
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<PatientDashboard />} />
                        <Route path="/patient/profile/:doc_patient_id" element={<PatientProfile />} />
                        <Route path="/patient/profile" element={<PatientProfile />} />
                      </Route>
                    </Route>  

                    {/*  Only be accessible by Doctor role  */}
                    {/* Doctor routes — wrapped by DoctorLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                      <Route path="/doctor" element={<DoctorLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<DoctorDashboard />} />
                        <Route path="availability" element={<DoctorAvailability />} />
                        <Route path="patients" element={<DoctorPatients />} />
                        <Route path="register" element={<Register />} />
                        <Route path="patient-profile/:doc_patient_id" element={<PatientProfile />} />
                        <Route path="patient-profile" element={<PatientProfile />} />
                        <Route path="voice-scribe" element={<VoiceScribePage />} />
                        <Route path="daily-queue" element={<DoctorDailyQueue />} />
                        <Route path="sessions/:queueEntryId" element={<DoctorSession />} />
                        <Route path="archive" element={<DoctorArchive />} />
                        <Route path="archive-session/:queueEntryId" element={<DoctorArchiveSession />} />
                        <Route path="profile" element={<DoctorProfile />} />
                      </Route>
                    </Route>
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App