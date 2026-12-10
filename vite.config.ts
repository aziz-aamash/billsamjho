import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'

// In development, serve /api/* with the same code Vercel runs.
// Without a GEMINI_API_KEY it answers with the sample bill so the UI can be tried offline.
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server: ViteDevServer) {
      const env = loadEnv('development', process.cwd(), '')
      Object.assign(process.env, env)
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/') || req.method !== 'POST') return next()
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const body = JSON.parse(Buffer.concat(chunks).toString() || '{}')
        res.setHeader('Content-Type', 'application/json')
        try {
          let result: unknown
          if (!process.env.GEMINI_API_KEY) {
            const { SAMPLE_BILL } = await server.ssrLoadModule('/src/sample.ts')
            await new Promise((r) => setTimeout(r, 1500))
            result = req.url.startsWith('/api/ask')
              ? { answer: `(Offline mock) You asked: "${body.question}". Add GEMINI_API_KEY to get a real answer.` }
              : SAMPLE_BILL
          } else {
            const core = await server.ssrLoadModule('/api/_lib/core.ts')
            result = req.url.startsWith('/api/ask') ? await core.askAboutBill(body) : await core.explainBill(body)
          }
          res.end(JSON.stringify(result))
        } catch (e: any) {
          res.statusCode = e?.status || 500
          res.end(JSON.stringify({ error: e?.message || 'Something went wrong' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
})
