import { defineConfig } from 'vite'
import { validateEstimate, json } from './worker/index.js'

// Mirrors the Worker's /api/estimate route so the form works during `bun run dev`.
function estimateApi() {
  return {
    name: 'estimate-api',
    configureServer(server) {
      server.middlewares.use('/api/estimate', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ ok: false, message: 'Method not allowed.' }))
          return
        }

        let body = ''
        req.on('data', (chunk) => {
          body += chunk
          if (body.length > 64_000) req.destroy()
        })
        req.on('end', async () => {
          const result = validateEstimate(body)
          const response = json(result.payload, result.status)
          if (result.lead) console.log('[estimate-request]', JSON.stringify(result.lead))
          res.statusCode = response.status
          res.setHeader('content-type', 'application/json')
          res.end(await response.text())
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [estimateApi()],
  server: { host: '127.0.0.1', port: 5173 },
})
