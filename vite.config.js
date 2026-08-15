import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Đường dẫn tương đối để cùng một bản build chạy được ở cả hai nơi: Vercel
  // phục vụ ở gốc domain (/), còn GitHub Pages phục vụ ở /Web-Shooter/. Hardcode
  // base tuyệt đối cho một bên sẽ làm bên kia 404 toàn bộ asset. App không dùng
  // client-side router nên đường dẫn tương đối là an toàn.
  base: './',
  plugins: [react()],
})
