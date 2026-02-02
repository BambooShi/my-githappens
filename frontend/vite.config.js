import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// configure Vite for React with a proxy to the backend API
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})