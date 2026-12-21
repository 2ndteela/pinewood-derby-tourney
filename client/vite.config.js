import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    // API calls go to the .NET server, so the client can use relative /api URLs in dev and prod
    proxy: { '/api': 'http://127.0.0.1:5000' },
  },
})
