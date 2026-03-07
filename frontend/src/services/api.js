// place to centralize call to backend API endpoints
// Can be splitted into multiple files if needed

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export const healthCheck = () => api.get('/healthcheck/')

export const uploadFile = async (file, fileType) =>{
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileType', fileType);

  return api.post('/upload/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
}

export const uploadOcr = async(text) =>{
  return api.post('/upload/ocr', text)
}
export const getPatientDirectoryEntries = () => api.get('/patient-directory/')

export const createPatientDirectoryEntry = (payload) =>
  api.post('/patient-directory/', payload)

export const updatePatientDirectoryEntry = (id, payload) =>
  api.patch(`/patient-directory/${id}/`, payload)

export const lookupPatientByUsername = (username) =>
  api.get(`/patients/lookup/${encodeURIComponent(username)}/`)
