import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Las fotos de perfil se sirven como archivos, no base64 inline.
  build: { assetsInlineLimit: 0 },
  server: {
    // Dev: proxear las rutas del backend al servicio FastAPI local.
    proxy: {
      '/auth':    { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/browser': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/captcha': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/session': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/health':  { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/geo':     { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '^/s/':     { target: 'http://127.0.0.1:8001', changeOrigin: true },
    },
  },
})
