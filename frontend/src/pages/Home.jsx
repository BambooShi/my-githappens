import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import { Stack, Title, Text, Loader } from '@mantine/core'

export function Home() {
  const navigate = useNavigate();
  const [loggedIn, setLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null);
  
  useEffect(() => {
    const checkUserAuth = async () => {
      try {
        const token = Cookies.get('accessToken');
        const res = await fetch(`${import.meta.env.VITE_API_URL}/me/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUserRole(data.role);
          setLoggedIn(true);
        } else {
          setLoggedIn(false);
        }
      } catch (error) {
        console.error('Error checking user auth:', error);
        setLoggedIn(false);
      }
    };
    checkUserAuth();
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      navigate('/login');
    } else if (userRole === 'nurse') {
      navigate('/nurse');
    } else if (userRole === 'doctor') {
      navigate('/doctor');
    } else if (userRole === 'patient') {
      navigate('/patient');
    }
  }, [loggedIn, userRole, navigate]);

  return (
    <div></div>
  )
}