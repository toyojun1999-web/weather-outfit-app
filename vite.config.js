import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const apiRoutes = {
  '/api/neo': 'api/neo.js',
  '/api/exoplanets': 'api/exoplanets.js',
  '/api/translate-apod': 'api/translate-apod.js',
  '/api/apod-image': 'api/apod-image.js',
};

// ローカル開発・previewでも Vercel Functions と同じハンドラを動かすための簡易ミドルウェア。
function localApiPlugin() {
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const url = new URL(req.url || '/', 'http://localhost');
      const file = apiRoutes[url.pathname];
      if (!file) return next();
      try {
        const mod = await import(`${pathToFileURL(path.resolve(file)).href}?t=${Date.now()}`);
        req.query = Object.fromEntries(url.searchParams.entries());
        if (req.method === 'POST') {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString('utf8');
          try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
        }
        res.status = (code) => { res.statusCode = code; return res; };
        res.json = (obj) => {
          if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(obj));
          return res;
        };
        await mod.default(req, res);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'local_api_error', message: String(err?.message || err) }));
      }
    });
  };
  return {
    name: 'local-api-functions',
    configureServer: attach,
    configurePreviewServer: attach,
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
});
