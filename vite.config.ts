import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Main bundle + pdf.worker are large; warning is informational. Raise limit to silence.
    chunkSizeWarningLimit: 2000,
  },
})
