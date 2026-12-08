import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Panel de administración, separado de la tienda (va en su propio dominio).
// En desarrollo /api va al backend (Backend/, puerto 4100; la demo usa API_TARGET).
// xfwd: pasa la IP del visitante (X-Forwarded-For) para que los límites por IP del backend funcionen.
const api = { '/api': { target: process.env.API_TARGET || 'http://localhost:4100', xfwd: true } }
// Demo por túnel de Cloudflare (../demo.sh): vite preview solo acepta esos dominios además de localhost.
const allowedHosts = ['.trycloudflare.com']

export default defineConfig({
  plugins: [react()],
  server: { port: 5181, proxy: api },
  preview: { port: 5181, proxy: api, allowedHosts },
})
