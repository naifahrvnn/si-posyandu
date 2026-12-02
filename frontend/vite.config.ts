import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Frontend berjalan di http://localhost:5173.
// Permintaan ke /api diteruskan ke backend di http://localhost:3000 (AC-01: frontend tidak akses DB langsung).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
