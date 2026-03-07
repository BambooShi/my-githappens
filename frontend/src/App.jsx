import './App.css';
import '@mantine/core/styles.css';
import Cookies from 'js-cookie';
import '@mantine/notifications/styles.css';

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'
import { Notifications } from '@mantine/notifications';

import TopBar from './components/layout/TopBar/TopBar.jsx'
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import { Home } from './pages/Home'
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
import PatientProfile from './pages/patient/Profile/PatientProfile.jsx';
import PatientLayout from './layouts/PatientLayout/PatientLayout.jsx'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import DailyQueue from './pages/nurse/DailyQueue/DailyQueue.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import NursePatients from './pages/nurse/Patients/Patients.jsx';
import DoctorDashboard from './pages/doctor/Dashboard/Dashboard.jsx';
import DoctorLayout from './layouts/DoctorLayout/DoctorLayout.jsx';
import DoctorPatients from './pages/doctor/Patients/Patients.jsx';
import Login from './pages/authentication/Login.jsx';
import Register from './pages/authentication/Register.jsx';
import ForgotPassword from './pages/authentication/ForgotPassword.jsx';
import ResetPasswordConfirm from './pages/authentication/ResetPasswordConfirm.jsx';

function App() {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
        try {
            const token = Cookies.get('accessToken');
            const res = await fetch(`${import.meta.env.VITE_API_URL}/me/`, { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
                const data = await res.json();
                setRole(data.role); // Logged in!
            }
        } catch (e) {
            // Not logged in, but we want to allow access to home page, so do nothing here
        }
    };
    checkAuth();
  }, []);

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
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgotpassword" element={<ForgotPassword />} />
                    <Route path="/reset-password/:uid/:token" element={<ResetPasswordConfirm />} />

                    {/*  Only be accessible by Nurse role  */}
                    <Route element={<ProtectedRoute allowedRoles={['nurse']} />}>
                      <Route path="/nurse" element={<NurseLayout />}>
                        {/* Default redirect: /nurse -> /nurse/dashboard */}
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<NurseDashboard />} />
                        <Route path="daily-queue" element={<DailyQueue />} />
                        <Route path="patients" element={<NursePatients />} />
                      </Route>
                    </Route>
        
                    {/*  Only be accessible by Patient role  */}
                    {/* Patient routes — wrapped by PatientLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
                      <Route path="/patient" element={<PatientLayout />}>
                        {/* Default redirect: /patient -> /patient/dashboard */}
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<PatientDashboard />} />
                        <Route path="profile" element={<PatientProfile />} />
                      </Route>
                    </Route>  

                    {/*  Only be accessible by Doctor role  */}
                    {/* Doctor routes — wrapped by DoctorLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                      <Route path="/doctor" element={<DoctorLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<DoctorDashboard />} />
                        <Route path="patients" element={<DoctorPatients />} />
                      </Route>
                    </Route>
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App