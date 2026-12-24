import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/admin/',
  plugins: [vue()],
  server: {
    port: 5174,
    proxy: {
      '/api': 'http://127.0.0.1:8081',
      // 发音音频走同源 /audio/...，dev 下同样转发到后端（线上由 Nginx 直接提供）
      '/audio': 'http://127.0.0.1:8081'
    }
  }
})
