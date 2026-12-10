import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Saat development, /api diteruskan ke Express (localhost:3000), sehingga kode fetch
// sama persis dengan production (Nginx menyajikan frontend + /api di satu domain).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // bisa dibuka dari HP di Wi-Fi yang sama (http://<IP-laptop>:5173)
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
