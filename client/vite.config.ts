import react from '@vitejs/plugin-react';
import { text } from 'node:stream/consumers';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Runs api/draft-request.ts during `npm run dev`, the way Vercel does when it's live.
 * It needs ANTHROPIC_API_KEY in the terminal that started the dev server.
 */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, import.meta.dirname, 'VITE_STDB_'));
      server.middlewares.use('/api/draft-request', async (req, res) => {
        const origin = `http://${req.headers.host}`;
        process.env.ALLOWED_ORIGIN = origin;
        const api = await server.ssrLoadModule('/../api/draft-request.ts');
        const answer: Response = await api.POST(
          new Request(`${origin}/api/draft-request`, {
            method: 'POST',
            headers: {
              origin: req.headers.origin ?? '',
              authorization: req.headers.authorization ?? '',
            },
            body: await text(req),
          }),
        );
        res.statusCode = answer.status;
        res.setHeader('content-type', 'application/json');
        res.end(await answer.text());
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
  // The Works cited page reads ../docs/WORKS-CITED.md, and the dev server runs ../api.
  server: { fs: { allow: ['..'] } },
});
