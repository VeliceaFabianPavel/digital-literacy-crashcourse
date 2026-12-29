import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'static' ? (process.env.BASE_PATH ?? '/digital-literacy-crashcourse/') : '/',
  build: { outDir: mode === 'static' ? 'dist-static' : 'dist', emptyOutDir: true, target: 'es2023' },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8790' } },
}));
