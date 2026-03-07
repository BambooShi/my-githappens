import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom';
import Cookies from 'js-cookie';
import axios from 'axios'
import { Stack, Title, Text, Loader } from '@mantine/core'

import { healthCheck } from '../services/api'
import TopBar from '../components/layout/TopBar/TopBar'

// A health check component to verify frontend-backend connectivity
// To be changed to a proper Home page later
export function Home() {
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [loggedIn, setLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null);

  const logoutUser = () => {
    // Clear cookies or local storage as needed
    // For example, if using cookies:
    Cookies.remove('accessToken');
    Cookies.remove('userRole');
    setLoggedIn(false);
    setMessage('You have been logged out.');
    setStatus('success');
  };
  
  useEffect(() => {
    const checkUserAuth = async () => {
      try {
        const token = Cookies.get('accessToken');
        const res = await fetch(`${import.meta.env.VITE_API_URL}/me/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMessage(`Welcome back, ${data.username}! Your role is: ${data.role}`);
          setStatus('success');
          setUserRole(data.role);
          setLoggedIn(true);
        } else {
          setMessage('You are not logged in. Please log in to access your dashboard.');
          setStatus('unauthenticated');
          setLoggedIn(false);
        }
      } catch (error) {
        setMessage('Error checking authentication status. Please try again later.');
        setStatus('error');
      }
    };
    checkUserAuth();
  }, []);

  return (
    <div>
      {/* Links to registration and login */}
      <nav>
        {loggedIn ? (
          // If logged in, show Logout
          <button onClick={logoutUser}>Logout</button>
        ) : (
          // If NOT logged in, show Login/Register
          <div className="auth-links">
              <Link to="/login" className="btn btn-primary">Login</Link> | 
              <Link to="/register" className="btn btn-secondary">Register</Link>
          </div>
        )}
      </nav>

      <Title order={1}>Home Page</Title>
      <Text size="lg">Welcome to the Home Page of the GitHappens project!</Text>
      <Text size='md'>{message}</Text>

      {loggedIn && userRole === 'nurse' && (
        <div>
          <Text size="md">As a nurse, you can access the <Link to="/nurse/dashboard">Nurse Dashboard</Link>.</Text>
        </div>
      )}

      {loggedIn && userRole === 'doctor' && (
        <div>
          <Text size="md">As a doctor, you can access the <Link to="/doctor/dashboard">Doctor Dashboard</Link>.</Text>
        </div>
      )}

      {loggedIn && userRole === 'patient' && (
        <div>
          <Text size="md">As a patient, you can access your <Link to="/patient/dashboard">Patient Dashboard</Link>.</Text>
        </div>
      )}

    </div>
    
  )
}