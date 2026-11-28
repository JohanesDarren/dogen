import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely: own chunk so the browser cache survives app deploys.
        advancedChunks: { groups: [{ name: 'vendor', test: /node_modules[\/](react|react-dom|react-router|scheduler|@tanstack)[\/]/ }] },
      },
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
})
