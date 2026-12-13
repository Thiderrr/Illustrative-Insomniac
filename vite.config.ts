import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function netlifyFunctionsDevPlugin(envVars: Record<string, string>): Plugin {
  return {
    name: 'netlify-functions-dev',
    configureServer(server) {
      Object.entries(envVars).forEach(([k, v]) => {
        if (process.env[k] === undefined) {
          process.env[k] = v;
        }
      });

      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        if (!rawUrl.startsWith('/.netlify/functions/')) {
          return next();
        }

        const urlObj = new URL(rawUrl, 'http://localhost');
        const fnName = urlObj.pathname.replace('/.netlify/functions/', '').split('/')[0];
        const fnFile = path.resolve(process.cwd(), 'netlify/functions', `${fnName}.mjs`);

        if (!fs.existsSync(fnFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `Function ${fnName} not found.` }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const bodyText = Buffer.concat(chunks).toString('utf8');

          const headers: Record<string, string> = {};
          for (const [key, val] of Object.entries(req.headers)) {
            if (typeof val === 'string') headers[key] = val;
            else if (Array.isArray(val)) headers[key] = val.join(', ');
          }
          if (!headers.origin && req.headers.host) {
            headers.origin = `http://${req.headers.host}`;
          }

          const mod = await import(`${pathToFileURL(fnFile).href}?t=${Date.now()}`);
          const result = await mod.handler({
            httpMethod: req.method || 'GET',
            headers,
            body: bodyText || null,
            queryStringParameters: Object.fromEntries(urlObj.searchParams.entries()),
          });

          res.statusCode = result?.statusCode || 200;
          if (result?.headers) {
            for (const [k, v] of Object.entries(result.headers)) {
              res.setHeader(k, String(v));
            }
          }
          res.end(result?.body || '');
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: (err as Error).message || 'Dev function error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const envVars = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), netlifyFunctionsDevPlugin(envVars)],
    build: {
      sourcemap: false,
    },
  };
});
