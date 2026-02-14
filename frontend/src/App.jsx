import './App.css';
import '@mantine/core/styles.css';

import { Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, Container, Title, Text, Stack } from '@mantine/core'

import TopBar from './components/layout/TopBar/TopBar.jsx'
import { Home } from './pages/Home'
import NurseDashboard from './pages/nurse/Dashboard/Dashboard.jsx'
import NurseLayout from './layouts/NurseLayout/NurseLayout.jsx'
import { Login } from './pages/Login';
import { Register } from './pages/Register';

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
                <TopBar user={user} loggedIn={loginstatus}></TopBar>

                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/nurse" element={<NurseLayout />}>
                        <Route index element={<NurseDashboard />} />
                    </Route>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                </Routes>
            </Stack>
        </Container>
    </MantineProvider>
  )
}

export default App