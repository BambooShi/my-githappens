// place to centralize call to backend API endpoints
// Can be splitted into multiple files if needed

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export const healthCheck = () => api.get('/healthcheck/')

export const uploadFile = async (file) =>{
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}

export const transcribeAudio = async (formData) => {
  return api.post('/transcribe/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}