import './App.css';
import '@mantine/core/styles.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import TopBar from './components/layout/TopBar/TopBar.jsx'
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import { Home } from './pages/Home'
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
import PatientLayout from './layouts/PatientLayout/PatientLayout.jsx'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import DoctorDashboard from './pages/doctor/Dashboard/Dashboard.jsx';
import DoctorLayout from './layouts/DoctorLayout/DoctorLayout.jsx';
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
        <Container size="lg" py="xl" sx={{ backgroundColor: '#f9f9f9' }}>
            <Stack spacing="lg">       {/* Arranges components vertically with large spacing */}
                {/* <TopBar user={user} loggedIn={loginstatus}></TopBar> */}

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/*  Only be accessible by Nurse role  */}
                    <Route element={<ProtectedRoute allowedRoles={['nurse']} />}>
                      <Route path="/nurse" element={<NurseLayout />}>
                      {/* Default redirect: /nurse -> /nurse/dashboard */}
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<NurseDashboard />} />
                      </Route>
                    </Route>
        
                    {/*  Only be accessible by Patient role  */}
                    {/* Patient routes — wrapped by PatientLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
                      <Route path="/patient" element={<PatientLayout />}>
                      {/* Default redirect: /patient -> /patient/dashboard */}
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<PatientDashboard />} />
                      </Route>
                    </Route>

                    {/*  Only be accessible by Doctor role  */}
                    {/* Doctor routes — wrapped by DoctorLayout */}
                    <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                      <Route path="/doctor" element={<DoctorLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<DoctorDashboard />} />
                      </Route>
                    </Route>
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App