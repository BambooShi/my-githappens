import './App.css';
import '@mantine/core/styles.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import { Home } from './pages/Home'
import PatientDashboard from './pages/patient/Dashboard/Dashboard.jsx'
import PatientLayout from './layouts/PatientLayout/PatientLayout.jsx'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import DoctorDashboard from './pages/doctor/Dashboard/Dashboard.jsx';
import DoctorLayout from './layouts/DoctorLayout/DoctorLayout.jsx';

function App() {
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
        <Routes>
            <Route path="/" element={<Home />} />
            {/* Nurse routes — wrapped by NurseLayout */}
            <Route path="/nurse" element={<NurseLayout />}>
            {/* Default redirect: /nurse -> /nurse/dashboard */}
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<NurseDashboard />} />
            {/* More nurse pages: */}
            {/* <Route path="scribe-hub" element={<NurseScribeHub />} /> */}
            {/* <Route path="daily-queue" element={<NurseDailyQueue />} /> */}
            {/* <Route path="patient-records" element={<NursePatientRecords />} /> */}
            {/* <Route path="patients" element={<NursePatients />} /> */}
            {/* <Route path="emergency" element={<NurseEmergency />} /> */}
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
            </Route>
        </Routes>
    </MantineProvider>
  )
}

export default App