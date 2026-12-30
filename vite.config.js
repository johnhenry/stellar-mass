import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // three.js is large, so the 3D view is its own chunk, loaded after the page.
  build: { chunkSizeWarningLimit: 950 },
})
