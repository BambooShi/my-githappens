import './App.css';
import '@mantine/core/styles.css';
import Cookies from 'js-cookie';

import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import { Home } from './pages/Home'
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
import PatientProfile from './pages/patient/Profile/PatientProfile.jsx';
import PatientLayout from './layouts/PatientLayout/PatientLayout.jsx'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import DailyQueue from './pages/nurse/DailyQueue/DailyQueue.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import DoctorDashboard from './pages/doctor/Dashboard/Dashboard.jsx';
import DoctorLayout from './layouts/DoctorLayout/DoctorLayout.jsx';
import Login from './pages/authentication/Login.jsx';
import Register from './pages/authentication/Register.jsx';

function App() {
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
            // Not logged in, redirect to login page
            navigate('/login');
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
        <Container size="lg" py="xl" sx={{ backgroundColor: '#f9f9f9' }}>
            <Stack spacing="lg">       {/* Arranges components vertically with large spacing */}
                {/* <TopBar user={user} loggedIn={loginstatus}></TopBar> */}

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route path="/nurse" element={<NurseLayout />}>
                    {/* Default redirect: /nurse -> /nurse/dashboard */}
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<NurseDashboard />} />
                    <Route path="daily-queue" element={<DailyQueue />} />
                    </Route>
        
                    {/* Patient routes — wrapped by PatientLayout */}
                    <Route path="/patient" element={<PatientLayout />}>
                    {/* Default redirect: /patient -> /patient/dashboard */}
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<PatientDashboard />} />
                    <Route path="profile" element={<PatientProfile />} />
                    </Route>


                    {/* Doctor routes — wrapped by DoctorLayout */}
                    <Route path="/doctor" element={<DoctorLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<DoctorDashboard />} />
                    </Route>
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App