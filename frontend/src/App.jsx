import './App.css';
import '@mantine/core/styles.css';

import { Routes, Route } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import { Home } from './pages/Home'
import {PatientDashboard} from './pages/patient-dashboard'

function App() {
  return (
    <MantineProvider 
        withGlobalStyles 
        withNormalizeCSS
        theme={{
            colorScheme: 'light',
            primaryColor: 'teal',
            fontFamily: 'Inter, sans-serif',
        }}
    >
    <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/patient-dashboard" element={<PatientDashboard />} />
        {/* Future routes */}
    </Routes>
        {/* <Container size="lg" py="xl" sx={{ backgroundColor: '#f9f9f9' }}>
            <Stack spacing="lg">       {/* Arranges components vertically with large spacing }
                <Title order={1}>{import.meta.env.VITE_APP_NAME}</Title>
                <Text c="dimmed">Sprint 0: Project Setup</Text>
                <Text size="sm">
                    React frontend initialized with Mantine UI.
                    Backend connectivity is demonstrated via a simple API call to the healthcheck endpoint.
                </Text>

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/patient-dashboard" element={<PatientDashboard />} />
                    {/* Future routes }
                </Routes>
            </Stack>
        </Container> */}
    </MantineProvider>
  )
}

export default App