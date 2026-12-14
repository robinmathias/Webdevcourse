import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Arenduses edastab Vite brauseri /api päringud Expressile pordil 3000.
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } }
})
