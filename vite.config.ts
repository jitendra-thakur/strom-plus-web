import { defineConfig } from 'vite'
import type { Connect } from 'vite'
import react from '@vitejs/plugin-react'
import { cached, grids, history, market } from './server/feeds.ts'

const prices = cached(market, 300000)
const tariffs = cached(grids, 24 * 3600000)
const past = {
  DK1: cached(() => history('DK1', 400), 6 * 3600000),
  DK2: cached(() => history('DK2', 400), 6 * 3600000),
}
const routes: Record<string, () => Promise<unknown>> = {
  '/api/prices': prices,
  '/api/grids': tariffs,
  '/api/history/DK1': past.DK1,
  '/api/history/DK2': past.DK2,
}
function install({ middlewares }: { middlewares: Connect.Server }) {
  middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next()
    const load = routes[req.url]
    if (!load) {
      res.statusCode = 404
      res.end()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    try {
      const data = await load()
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(data))
    } catch (error) {
      console.error(req.url, error)
      res.statusCode = 502
      res.end(JSON.stringify({ error: 'Could not update this provider.' }))
    }
  })
}
// Strict CSP for the built site only (dev needs inline scripts and websockets).
// The page may only load its own files and call Eloverblik; nothing else can receive a token.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.eloverblik.dk",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')
const securityHeaders = {
  name: 'csp-meta',
  apply: 'build' as const,
  transformIndexHtml: (html: string) =>
    html.replace(
      '<meta charset="utf-8" />',
      `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="no-referrer" />`,
    ),
}

export default defineConfig({
  server: { host: '127.0.0.1', port: 5176, strictPort: true },
  preview: { host: '127.0.0.1', port: 5176, strictPort: true },
  plugins: [
    react(),
    securityHeaders,
    {
      name: 'local-electricity-prices',
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
})
