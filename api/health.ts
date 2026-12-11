import type { VercelRequest, VercelResponse } from '@vercel/node'
import { MODEL, endpointFor } from './_lib/core.js'

export const config = { maxDuration: 30 }

// Quick check that the AI key and model work. Never returns the key itself.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const key = process.env.GEMINI_API_KEY || ''
  const info: Record<string, unknown> = {
    model: MODEL,
    hasKey: Boolean(key),
    keyType: key.startsWith('AQ.') ? 'vertex-express' : key.startsWith('AIza') ? 'ai-studio' : key ? 'unknown' : 'none',
  }
  if (!key) return res.status(500).json(info)
  const started = Date.now()
  try {
    const api = req.query.api === 'gemini' || req.query.api === 'vertex' ? (req.query.api as string) : undefined
    info.api = api ?? 'auto'
    const r = await fetch(endpointFor(key, MODEL, api), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with the word OK.' }] }] }),
      signal: AbortSignal.timeout(25_000),
    })
    const data: any = await r.json().catch(() => ({}))
    info.status = r.status
    info.ms = Date.now() - started
    info.reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.slice(0, 40) ?? null
    info.error = data?.error?.message?.slice(0, 300) ?? null
    return res.status(r.ok ? 200 : 502).json(info)
  } catch (e) {
    info.ms = Date.now() - started
    info.error = e instanceof Error ? e.message : String(e)
    return res.status(504).json(info)
  }
}
