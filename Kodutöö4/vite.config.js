import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Vue pistikprogramm teisendab .vue failide mallid ja skriptid koodiks, mida brauser saab käivitada.
  plugins: [vue()],
  // Arenduses edastab Vite brauseri /api päringud Expressile pordil 3000.
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } }
})
