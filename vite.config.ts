import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Las fotos de perfil se sirven como archivos, no base64 inline.
  build: { assetsInlineLimit: 0 },
})
