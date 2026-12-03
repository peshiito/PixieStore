import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo /api va al backend (Backend/, puerto 4100).
const api = { '/api': 'http://localhost:4100' }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
})
