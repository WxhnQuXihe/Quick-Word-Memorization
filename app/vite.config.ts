import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/',
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8081',
      '/media': {
        target: 'http://47.95.66.191:8082',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': 'http://127.0.0.1:8081',
      '/media': {
        target: 'http://47.95.66.191:8082',
        changeOrigin: true
      }
    }
  }
})
