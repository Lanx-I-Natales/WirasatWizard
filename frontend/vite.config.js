import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// During development the frontend runs on port 5173 and the Python API on port 8000.
// The proxy forwards every /api request to the API, so the browser sees one origin
// and no CORS setup is needed.
const api = { '/api': 'http://127.0.0.1:8000' }

export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
})
