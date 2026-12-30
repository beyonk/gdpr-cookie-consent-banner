import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [ sveltekit() ],
  server: {
    allowedHosts: [
      'beyonk.build'
    ]
  },
  resolve: process.env.VITEST ? { conditions: [ 'browser' ] } : undefined,
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: { url: 'https://shop.example.com' }
    }
  }
})
