// place to centralize call to backend API endpoints
// Can be splitted into multiple files if needed

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export const healthCheck = () => api.get('/healthcheck/')