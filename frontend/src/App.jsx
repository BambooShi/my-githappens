import './App.css';
import '@mantine/core/styles.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import { Home } from './pages/Home'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import { Login } from './pages/Login';
import { Register } from './pages/Register';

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
        <Container size="lg" py="xl" sx={{ backgroundColor: '#f9f9f9' }}>
            <Stack spacing="lg">       {/* Arranges components vertically with large spacing */}
                <Title order={1}>{import.meta.env.VITE_APP_NAME}</Title>
                <Text c="dimmed">Sprint 0: Project Setup</Text>
                <Text size="sm">
                    React frontend initialized with Mantine UI.
                    Backend connectivity is demonstrated via a simple API call to the healthcheck endpoint.
                </Text>

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/nurse" element={<NurseLayout />} />
                    {/* Default redirect: /nurse -> /nurse/dashboard */}
                    {/* <Route index element={<Navigate to="dashboard" replace />} /> */}
                    <Route path="/dashboard" element={<NurseDashboard />} />
                    {/* Future routes for dashboard, profile, etc. will go here */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App