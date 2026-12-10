# BillSamjho ⚡ — understand your bijli bill in 30 seconds

Electricity bills in Pakistan are full of lines most people don't understand: FPA, FC surcharge, GST, electricity duty, arrears, deferred amounts, late payment surcharge. Crossing 200 units can quietly push a household onto a higher rate for months.

**BillSamjho** lets anyone take a photo of their bill and get:

- every charge explained in plain **English, Urdu or Roman Urdu**
- a breakdown of where the money goes (electricity vs taxes vs adjustments)
- alerts for things worth checking: above 200 units, late payment surcharge, arrears, income tax lines, readings that don't add up, usage much higher than last year
- practical, bill-specific tips to lower next month's bill
- a chat box to ask follow-up questions about that bill

It works with bills from MEPCO, LESCO, IESCO, FESCO, GEPCO, PESCO, HESCO, SEPCO, QESCO, TESCO and K-Electric.

## How it works

1. The photo is resized in the browser (to keep uploads small on mobile data).
2. A serverless function sends it to **Google Gemini** with a strict JSON schema, so the model returns structured data: bill details, every charge with a category and explanation, the usage history table, alerts and tips.
3. The prompt tells the model to only report numbers printed on the bill, never to invent tariff rates, and to say when something is unreadable.
4. The React app renders the result; follow-up questions are answered from the extracted bill data.

Photos are not stored. The app has no database.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS · Vercel serverless functions · Gemini API

## Run locally

```bash
npm install
cp .env.example .env.local   # add your Gemini API key
npm run dev
```

Without a key, the dev server answers with the built-in sample bill so the interface can still be tried.

## Environment variables

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio API key (server-side only) |
| `GEMINI_MODEL` | Optional, defaults to `gemini-3.5-flash` |

## Notes

- Built during Silicon Valley Buildathon / SLAY HACKS 2026. Started from the standard Vite React + TypeScript template.
- The sample bill uses made-up numbers.
- AI can make mistakes. Always confirm with your electricity company before paying or disputing a bill.

Made by [Aamash Aziz](https://www.linkedin.com/in/aamash-aziz-2aaa81328/).
