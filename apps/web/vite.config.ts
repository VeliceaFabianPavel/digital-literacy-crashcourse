import { validateContent } from '@lumen/content/schema';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { offline } from './offline.ts';

const OUT: Record<string, string> = { static: 'dist-static', e2e: 'dist-e2e' };

/** Shows the private reference pictures on /dev/parity while the course is being built. */
const referencePictures: Plugin = {
  name: 'lumen-reference',
  configureServer(server) {
    server.middlewares.use('/reference', (req, res, next) => {
      const file = join(import.meta.dirname, '../../reference/windows', basename(req.url ?? ''));
      if (!existsSync(file)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      if (file.endsWith('.png')) createReadStream(file).pipe(res.setHeader('Content-Type', 'image/png'));
      else next();
    });
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), referencePictures, { name: 'lumen-content', buildStart: validateContent }, ...(mode === 'e2e' ? [] : [offline(mode === 'static')])],
  base: mode === 'static' ? (process.env.BASE_PATH ?? '/digital-literacy-crashcourse/') : '/',
  build: { outDir: OUT[mode] ?? 'dist', emptyOutDir: true, target: 'es2023' },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8790' } },
}));
