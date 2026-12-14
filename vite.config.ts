import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

declare const process: any;

const kingschatDevCallbackPlugin = () => ({
  name: 'kingschat-dev-callback',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      const url = req.url || '';
      const contentType = String(req.headers['content-type'] || '');
      if (
        req.method === 'POST' &&
        (url === '/' || url.indexOf('/kingschat/callback') === 0) &&
        contentType.indexOf('application/x-www-form-urlencoded') !== -1
      ) {
        let body = '';
        req.on('data', (chunk: any) => {
          body += chunk.toString('utf8');
        });
        req.on('end', () => {
          const params = new URLSearchParams(body);
          const code = params.get('code') || '';
          const origin = params.get('origin') || '';
          res.statusCode = 303;
          res.setHeader(
            'Location',
            `/kingschat/callback#code=${encodeURIComponent(code)}&origin=${encodeURIComponent(origin)}`
          );
          res.end();
        });
        return;
      }
      next();
    });
  }
});

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    // A production build must know where the live API is; otherwise it would silently call localhost
    const apiUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL || process.env.VITE_API_BASE_URL
    if (!apiUrl || apiUrl.includes('localhost') || apiUrl.includes('127.0.0.1')) {
      if (process.env.ALLOW_LOCAL_API !== 'true') {
        throw new Error(
          'VITE_API_BASE_URL must be set to the deployed backend (e.g. https://api.example.co.uk/api) ' +
          'before building for production. See .env.production.example. ' +
          'To build against a local backend anyway, set ALLOW_LOCAL_API=true.'
        )
      }
    }
  }

  return {
    plugins: [react(), kingschatDevCallbackPlugin()],
  }
})
