import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo /api va al backend (Backend/, puerto 4100; la demo usa API_TARGET).
// xfwd: pasa la IP del visitante (X-Forwarded-For) para que los límites por IP del backend funcionen.
const api = { '/api': { target: process.env.API_TARGET || 'http://localhost:4100', xfwd: true } }
// Demo por túnel de Cloudflare (../demo.sh): vite preview solo acepta esos dominios además de localhost.
const allowedHosts = ['.trycloudflare.com']

// Dirección pública de la tienda para la vista previa del link (og:image tiene que ser absoluta).
// SITE_URL=https://tu-dominio npm run build. Sin SITE_URL quedan rutas relativas (sirve en local).
const siteUrl = (process.env.SITE_URL || '').replace(/\/+$/, '')
const siteUrlInHtml = { name: 'site-url', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', siteUrl) } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrlInHtml],
  server: { proxy: api },
  preview: { proxy: api, allowedHosts },
})
