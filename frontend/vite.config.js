import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // For local use: php -S localhost:8000 -t public
  server: { proxy: { '/api': 'http://localhost:8000' } },
})
