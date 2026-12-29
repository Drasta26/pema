import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

// Stamp each build into the service worker's cache name, so every release
// installs a new worker and the app can offer "New version available".
function stampServiceWorker(): Plugin {
  return {
    name: 'stamp-service-worker',
    apply: 'build',
    closeBundle() {
      const file = path.resolve(__dirname, 'dist/sw.js');
      if (!fs.existsSync(file)) return;
      const stamped = fs.readFileSync(file, 'utf8').replace("'pema-v1'", `'pema-${Date.now()}'`);
      fs.writeFileSync(file, stamped);
    },
  };
}

// GitHub Pages cannot send security headers (public/_headers only works on Cloudflare Pages), so the
// published build carries its content security policy as a meta tag. frame-ancestors can't be set this
// way; index.html has a small check for being shown inside another site instead. Not added in development,
// where Vite needs inline scripts for live reload.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "font-src 'self' data:", "media-src 'self' blob:", "connect-src 'self' https://pema-relay.rentuk.workers.dev https://pema-circle.rentuk.workers.dev",
  "frame-src https://www.youtube-nocookie.com", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'",
  "base-uri 'self'", "form-action 'none'",
].join('; ');
function securityPolicy(): Plugin {
  return {
    name: 'security-policy',
    apply: 'build',
    transformIndexHtml: html => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), stampServiceWorker(), securityPolicy()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Set DISABLE_HMR=true to turn off live reload and file watching (saves CPU during automated edits).
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
