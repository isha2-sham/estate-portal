import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development the React app calls "/api/..." and Vite forwards it to the Express server.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
})
