import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Keep the old Pages URL usable while the custom domain propagates.
const pages = process.env.GITHUB_ACTIONS === 'true' && !process.env.VERCEL

export default defineConfig({
  plugins: [react()],
  base: pages ? '/s1-helper/' : '/',
  build: {
    outDir: pages ? '../dist' : 'dist',
  },
})
