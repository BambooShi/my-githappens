import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom';
import axios from 'axios'
import { Stack, Title, Text, Loader } from '@mantine/core'

import { healthCheck } from '../services/api'
import TopBar from '../components/layout/TopBar/TopBar'

// A health check component to verify frontend-backend connectivity
// To be changed to a proper Home page later
export function Home() {
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const user = {
    username: localStorage.getItem('username'),
    station: localStorage.getItem('station') || 'Station 4 - ER', // Placeholder, ideally this would come from user data
    avatar: '', // Assuming you store avatar URL in localStorage
  };

  const loggedIn = !!localStorage.getItem('token'); // check if token exists to determine login status

  const logoutUser = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh');
    localStorage.removeItem('role');
    localStorage.removeItem('username');
    localStorage.removeItem('station');
    window.location.reload(); // Refresh to update UI after logout
  }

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

    </div>
    
  )
}