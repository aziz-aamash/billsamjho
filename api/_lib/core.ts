// Shared logic for the /api/explain and /api/ask functions.
// Calls the Gemini API over REST so there are no extra dependencies.

export type Lang = 'en' | 'ur' | 'roman'

const LANG_NAME: Record<Lang, string> = {
  en: 'simple English',
  ur: 'Urdu (Urdu script, simple everyday words)',
  roman: 'Roman Urdu (Urdu written in English letters, like a WhatsApp message)',
}

export const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash'

// Gemini API by default; set GEMINI_API_TYPE=vertex to use a Vertex AI express-mode key instead.
export function endpointFor(_key: string, model: string, api = process.env.GEMINI_API_TYPE) {
  return api === 'vertex'
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const SYSTEM_PROMPT = `You are BillSamjho, an assistant that helps households in Pakistan understand their electricity (bijli) bills.
Bills can come from any distribution company: MEPCO, LESCO, IESCO, FESCO, GEPCO, PESCO, HESCO, SEPCO, QESCO, TESCO or K-Electric.

Rules:
- Read the bill image carefully. Only report values that are printed on the bill. Never invent or estimate numbers. If a value is missing or unreadable, use null.
- Explain every charge line in plain words for someone with no technical background: what it is and why it is on the bill.
- The charges list must contain only individual components that add up to the amount payable. Do NOT list subtotal or total lines (for example "Total Electricity Charges" when its parts are also listed, "Net Charges", "Current Bill", "Grand Total", "Payable Within Due Date"). If only a total is printed for a group, list that one line instead of its parts.
- Subsidies, relief, rebates and credits reduce the bill: give them a negative amount and category "credit".
- In the history table, copy each month's units exactly as printed. Months are usually printed like "NOV 26" meaning November 2026. If a value is unreadable, use null instead of guessing.
- Do not quote tariff rates, tax percentages or government rules unless they are printed on this bill. If you mention a general rule, say it "usually" applies and suggest confirming with the company.
- Flag things worth checking, for example: units above 200 (households usually lose "protected" status and move to a higher rate), income tax or extra tax lines (often removable for people on FBR's Active Taxpayer List), arrears or deferred amounts, late payment surcharge, fuel price adjustment (FPA/FCA) or quarterly adjustments, units that do not match present minus previous reading, readings marked estimated/defective/detection, and usage much higher than the same month last year in the bill's history table.
- Saving tips must be specific to this bill's usage (for example how many units they are above or below 200), practical in a Pakistani home, and short.
- Privacy: never copy personal details into any field: no names, addresses, reference numbers, consumer IDs, meter numbers or phone numbers. They are not needed to explain the bill.
- Be honest about uncertainty. If the image is not an electricity bill, set isElectricityBill to false and explain in readabilityNote.`

// Gemini responseSchema (OpenAPI subset)
const BILL_SCHEMA = {
  type: 'object',
  properties: {
    isElectricityBill: { type: 'boolean' },
    company: { type: 'string', nullable: true },
    billMonth: { type: 'string', nullable: true },
    dueDate: { type: 'string', nullable: true },
    tariff: { type: 'string', nullable: true },
    sanctionedLoad: { type: 'string', nullable: true },
    previousReading: { type: 'number', nullable: true },
    presentReading: { type: 'number', nullable: true },
    unitsConsumed: { type: 'number', nullable: true },
    totalPayable: { type: 'number', nullable: true },
    payableAfterDueDate: { type: 'number', nullable: true },
    summary: { type: 'string', description: '2-3 sentence plain-language summary of this bill' },
    charges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Charge name as printed, plus a short plain name' },
          amount: { type: 'number', description: 'Negative for subsidies and credits' },
          category: { type: 'string', enum: ['energy', 'adjustment', 'tax', 'fixed', 'arrears', 'credit', 'other'] },
          explanation: { type: 'string' },
          flag: { type: 'string', enum: ['none', 'check'] },
        },
        required: ['name', 'amount', 'category', 'explanation', 'flag'],
      },
    },
    history: {
      type: 'array',
      description: 'Monthly units/bill history table printed on the bill, oldest first',
      items: {
        type: 'object',
        properties: {
          month: { type: 'string' },
          units: { type: 'number', nullable: true },
          bill: { type: 'number', nullable: true },
        },
        required: ['month'],
      },
    },
    alerts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
          severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
        },
        required: ['title', 'detail', 'severity'],
      },
    },
    tips: { type: 'array', items: { type: 'string' } },
    readabilityNote: { type: 'string', nullable: true },
  },
  required: ['isElectricityBill', 'summary', 'charges', 'history', 'alerts', 'tips'],
}

async function callGemini(body: unknown): Promise<string> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new ApiError(500, 'The server is missing GEMINI_API_KEY.')

  const started = Date.now()
  let res: Response
  try {
    res = await fetch(endpointFor(key, MODEL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(50_000),
    })
  } catch (e) {
    console.error('[gemini] request failed after', Date.now() - started, 'ms', e)
    throw new ApiError(504, 'The AI took too long to answer. Please try again.')
  }
  const data: any = await res.json().catch(() => ({}))
  console.log('[gemini]', MODEL, res.status, Date.now() - started, 'ms')
  if (!res.ok) {
    console.error('[gemini] error body', JSON.stringify(data).slice(0, 500))
    const msg = data?.error?.message || `Gemini request failed (${res.status})`
    throw new ApiError(res.status === 429 ? 429 : 502, msg)
  }
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .map((p: { text?: string }) => p.text || '')
    .join('')
  if (!text) throw new ApiError(502, 'The AI returned an empty answer. Please try again.')
  return text
}

function checkLang(lang: unknown): Lang {
  return lang === 'ur' || lang === 'roman' ? lang : 'en'
}

export async function explainBill(input: { image?: string; mimeType?: string; lang?: string }) {
  const { image, mimeType } = input
  if (!image || typeof image !== 'string') throw new ApiError(400, 'Please upload a photo of your bill.')
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(mimeType || '')) throw new ApiError(400, 'Please upload a JPG, PNG or WebP image.')
  if (image.length > 6_000_000) throw new ApiError(413, 'That photo is too large. Please use a smaller photo.')
  const lang = checkLang(input.lang)

  const text = await callGemini({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: image } },
          {
            text: `Read this bill and explain it. Write every explanation, alert, tip and the summary in ${LANG_NAME[lang]}. Keep charge names as printed on the bill. Amounts are in Pakistani rupees as plain numbers.`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: BILL_SCHEMA,
    },
  })

  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError(502, 'Could not read the AI response. Please try again.')
  }
}

export async function askAboutBill(input: { bill?: unknown; question?: string; lang?: string }) {
  const question = (input.question || '').toString().trim().slice(0, 500)
  if (!question) throw new ApiError(400, 'Please type a question.')
  if (!input.bill || typeof input.bill !== 'object') throw new ApiError(400, 'Explain a bill first.')
  const lang = checkLang(input.lang)
  const bill = JSON.stringify(input.bill).slice(0, 20_000)

  const answer = await callGemini({
    systemInstruction: {
      parts: [
        {
          text: `${SYSTEM_PROMPT}

You are now answering a follow-up question about a bill that was already read. The bill data is JSON below. Base your answer on it. If the answer is not in the data, say so and suggest what to check or who to ask (the company's helpline or the nearest customer service centre). Answer in ${LANG_NAME[lang]}, in at most 120 words, as plain text without markdown.

BILL DATA:
${bill}`,
        },
      ],
    },
    contents: [{ role: 'user', parts: [{ text: question }] }],
    generationConfig: { temperature: 0.3 },
  })
  return { answer: answer.trim() }
}
