import { useEffect, useState } from 'react'
import axios from 'axios'
import { Stack, Title, Text, Loader } from '@mantine/core'

import { healthCheck } from '../services/api'

// A health check component to verify frontend-backend connectivity
// To be changed to a proper Home page later
export function Home() {
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    healthCheck()
      .then((res) => {
        setStatus(res.data.status)
        setMessage(res.data.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage('Failed to connect to backend')
        console.error('API fetch error:', err); // log
      })
  }, [])

  return (
    <div>
      <div>
        {/* login and register links */}
        <a href="/login">Login</a> | <a href="/register">Register</a>
      </div>
      <Stack spacing="lg">
        <Title order={1}>Frontend & Backend Connectivity Test</Title>
        {/* conditional rendering based on status from API */}
        {status === 'loading' ? (
          <Loader variant="dots" />
        ) : (
          <>
            <Text>Status: {status}</Text>
            <Text>Message: {message}</Text>
          </>
        )}
      </Stack>
    </div>
    
  )
}