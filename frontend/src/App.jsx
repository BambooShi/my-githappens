import './App.css';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'
import { Notifications } from '@mantine/notifications';

import { Home } from './pages/Home'
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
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

function App() {
  const loginstatus = !!localStorage.getItem('token'); // check if token exists to determine login status
  const user = {
    username: localStorage.getItem('username'),
    station: localStorage.getItem('station') || 'Station 4 - ER', // Placeholder, ideally this would come from user data
    avatar: '', // Assuming you store avatar URL in localStorage
  };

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

                    <Route path="/nurse" element={<NurseLayout />}>
                    {/* Default redirect: /nurse -> /nurse/dashboard */}
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<NurseDashboard />} />
                    <Route path="daily-queue" element={<DailyQueue />} />
                    <Route path="patients" element={<NursePatients />} />
                    </Route>
        
                    {/* Patient routes — wrapped by PatientLayout */}
                    <Route path="/patient" element={<PatientLayout />}>
                    {/* Default redirect: /patient -> /patient/dashboard */}
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<PatientDashboard />} />
                    </Route>

                    {/* Doctor routes — wrapped by DoctorLayout */}
                    <Route path="/doctor" element={<DoctorLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<DoctorDashboard />} />
                      <Route path="patients" element={<DoctorPatients />} />
                    </Route>
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App