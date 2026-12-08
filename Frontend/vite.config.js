import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo /api va al backend (Backend/, puerto 4100; la demo usa API_TARGET).
const api = { '/api': process.env.API_TARGET || 'http://localhost:4100' }
// Demo por túnel de Cloudflare (../demo.sh): vite preview solo acepta esos dominios además de localhost.
const allowedHosts = ['.trycloudflare.com']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api, allowedHosts },
})
