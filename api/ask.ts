import type { VercelRequest, VercelResponse } from '@vercel/node'
import { ApiError, askAboutBill } from './_lib/core.js'

export const config = { maxDuration: 60 }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' })
  try {
    const result = await askAboutBill(req.body || {})
    return res.status(200).json(result)
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 500
    const message = e instanceof Error ? e.message : 'Something went wrong'
    return res.status(status).json({ error: message })
  }
}
