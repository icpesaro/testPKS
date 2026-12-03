import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: l'app funziona anche se pubblicata in una sottocartella
export default defineConfig({
  base: './',
  plugins: [react()],
})
