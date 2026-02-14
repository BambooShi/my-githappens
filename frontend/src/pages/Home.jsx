import { useEffect, useState } from 'react'
import axios from 'axios'
import { Stack, Title, Text, Loader } from '@mantine/core'

import { healthCheck } from '../services/api'

// A health check component to verify frontend-backend connectivity
// To be changed to a proper Home page later
export function Home() {
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  return (
        <div>
      
      Home Page
    </div>
    
  )
}