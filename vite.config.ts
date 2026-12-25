import { Readable } from 'node:stream'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** Runs the Vercel functions in /api during `npm run dev`. */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv('development', server.config.root, '')
      for (const key of ['GEMINI_API_KEY', 'GEMINI_WEB_SEARCH', 'GMAIL_APP_PASSWORD', 'GMAIL_USER']) if (env[key]) process.env[key] ??= env[key]

      server.middlewares.use(async (req, res, next) => {
        const name = req.url?.match(/^\/api\/(\w+)(?:\?|$)/)?.[1]
        if (!name) return next()
        try {
          const handlers = await server.ssrLoadModule(`/api/${name}.ts`)
          const handler = handlers[req.method ?? 'GET'] as ((r: Request) => Promise<Response>) | undefined
          if (!handler) return void res.writeHead(405).end()
          const abort = new AbortController()
          res.on('close', () => abort.abort())
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
          const response = await handler(
            new Request(`http://${req.headers.host}${req.url}`, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              signal: abort.signal,
              ...(hasBody && { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' }),
            }),
          )
          res.writeHead(response.status, Object.fromEntries(response.headers))
          if (response.body) for await (const chunk of response.body) res.write(chunk)
          res.end()
        } catch (e) {
          server.config.logger.error(String(e instanceof Error ? e.stack : e))
          if (!res.headersSent) res.writeHead(500)
          res.end()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
})
