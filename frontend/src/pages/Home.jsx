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
      {!loggedIn ? (
        navigate('/login')
      ) : (
        <div>
          {userRole === 'nurse' && (
            navigate('/nurse')
          )}

          {userRole === 'doctor' && (
            navigate('/doctor')
          )}

          {userRole === 'patient' && (
            navigate('/patient')
          )}
        </div>
      )}

    </div>
    
  )
}