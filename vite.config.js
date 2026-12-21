import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import './scripts/locations.mjs'

const proxy = {
  '/api/v1/': {
    target: 'https://vinodrai-965df8cfa7f3.herokuapp.com',
    changeOrigin: true,
    secure: true,
  },
}
export default defineConfig({
  server: { port: 5175, strictPort: true, host: '127.0.0.1', proxy },
  preview: { host: '127.0.0.1', proxy },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@radix-ui/')) return 'radix'
          if (id.includes('/node_modules/react-day-picker/') || id.includes('/node_modules/date-fns/')) return 'calendar'
        },
      },
    },
  },
  plugins: [react()],
})
