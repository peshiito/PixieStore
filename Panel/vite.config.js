import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Panel de administración, separado de la tienda (va en su propio dominio).
// En desarrollo /api va al backend (Backend/, puerto 4100).
const api = { '/api': 'http://localhost:4100' }

export default defineConfig({
  plugins: [react()],
  server: { port: 5181, proxy: api },
  preview: { port: 5181, proxy: api },
})
