import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Serves root `/data/rotations/*.json` during dev and copies it to `dist/data/rotations` on build,
 * keeping a single source of truth in `/data/rotations/`.
 */
function rotationDataPlugin(): Plugin {
  const sourceDir = path.resolve(__dirname, 'data', 'rotations');

  return {
    name: 'oncology-rotation-data',
    configureServer(server) {
      const serveData = (req: { url?: string }, res: { setHeader: (k: string, v: string) => void } & NodeJS.WritableStream, next: () => void) => {
        const rawUrl = req.url || '/';
        // Let Vite transform ES module imports (e.g. `*.json?import`) into JS modules
        if (rawUrl.includes('import')) {
          next();
          return;
        }
        const cleanUrl = rawUrl.split('?')[0].replace(/^\/+/, '');
        if (!cleanUrl || cleanUrl.includes('..')) {
          next();
          return;
        }
        const filePath = path.join(sourceDir, cleanUrl);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      };

      server.middlewares.use('/data/rotations', serveData);
      server.middlewares.use('/so-tay-noi-tru/data/rotations', serveData);
    },
    closeBundle() {
      const targetDir = path.resolve(__dirname, 'dist', 'data', 'rotations');
      if (fs.existsSync(sourceDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
        for (const entry of fs.readdirSync(sourceDir)) {
          const srcFile = path.join(sourceDir, entry);
          const dstFile = path.join(targetDir, entry);
          if (fs.statSync(srcFile).isFile()) {
            fs.copyFileSync(srcFile, dstFile);
          }
        }
      }
    },
  };
}

export default defineConfig({
  base: '/so-tay-noi-tru/',
  plugins: [react(), rotationDataPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
