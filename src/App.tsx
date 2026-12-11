import { useRef, useState } from 'react'
import type { BillResult, Lang } from './types'
import { prepareImage } from './image'
import { SAMPLE_BILL } from './sample'
import Results from './Results'

const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'roman', label: 'Roman Urdu' },
  { id: 'ur', label: 'اردو' },
]

const STEPS = ['Reading your bill…', 'Finding every charge…', 'Checking for extra charges…', 'Writing it in simple words…']

export default function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [photo, setPhoto] = useState<{ data: string; mimeType: string; preview: string } | null>(null)
  const [result, setResult] = useState<BillResult | null>(null)
  const [isSample, setIsSample] = useState(false)
  const [resultLang, setResultLang] = useState<Lang>('en')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  async function onFile(file?: File | null) {
    if (!file) return
    setError(null)
    if (!file.type.startsWith('image/')) {
      setError('Please choose a photo (JPG or PNG) of your bill.')
      return
    }
    try {
      setPhoto(await prepareImage(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open that photo.')
    }
  }

  async function explain() {
    if (!photo) return
    setLoading(true)
    setError(null)
    setStep(0)
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2500)
    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: photo.data, mimeType: photo.mimeType, lang }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
      setResult(data as BillResult)
      setIsSample(false)
      setResultLang(lang)
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      clearInterval(timer)
      setLoading(false)
    }
  }

  function trySample() {
    setResult(SAMPLE_BILL)
    setIsSample(true)
    setResultLang('en')
    setError(null)
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-bolt shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#0f172a" aria-hidden="true">
              <path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6L13.5 2z" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-tight">BillSamjho</span>
        </div>
        <span className="urdu hidden text-sm text-slate-500 sm:block" dir="rtl">اپنا بجلی کا بل سمجھیں</span>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-start gap-10 pt-4 md:grid-cols-2 md:pt-10">
          <div>
            <p className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              For MEPCO, LESCO, IESCO, FESCO, GEPCO, PESCO, HESCO, K-Electric and others
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Understand your bijli bill <span className="bg-bolt px-1">in 30 seconds.</span>
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Take a photo of your electricity bill. BillSamjho explains every charge in simple English or Urdu, flags extra charges worth
              checking, and tells you how to bring next month's bill down.
            </p>
            <ul className="mt-6 space-y-2 text-slate-700">
              <li>✓ Every line explained: FPA, FC surcharge, GST, arrears and more</li>
              <li>✓ Warns you when you cross 200 units or pay a late surcharge</li>
              <li>✓ Ask follow-up questions in your own words</li>
            </ul>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                onFile(e.dataTransfer.files?.[0])
              }}
              className={`relative flex min-h-60 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition ${
                dragging ? 'border-bolt-deep bg-amber-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              {photo ? (
                <img src={photo.preview} alt="Your bill" className="max-h-80 w-full object-contain" />
              ) : (
                <div className="p-6 text-center">
                  <div className="mb-2 text-4xl">📷</div>
                  <p className="font-semibold">Take a photo or upload your bill</p>
                  <p className="mt-1 text-sm text-slate-500">Front side of the bill, flat and in good light</p>
                  <p className="mt-2 text-xs text-slate-400">Tip: cover your name and reference number. BillSamjho doesn't need them.</p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </div>
            {photo && (
              <button onClick={() => fileRef.current?.click()} className="mt-2 text-sm font-medium text-slate-500 underline">
                Use a different photo
              </button>
            )}

            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-slate-600">Explain it in</p>
              <div className="grid grid-cols-3 gap-2">
                {LANGS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLang(l.id)}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      lang === l.id ? 'border-ink bg-ink text-white' : 'border-slate-200 bg-white hover:border-slate-400'
                    } ${l.id === 'ur' ? 'urdu' : ''}`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={explain}
              disabled={!photo || loading}
              className="mt-4 w-full rounded-2xl bg-bolt px-5 py-4 text-lg font-extrabold text-ink shadow-sm transition hover:bg-bolt-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? STEPS[step] : 'Explain my bill →'}
            </button>

            {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-4 flex items-center justify-between text-sm">
              <button onClick={trySample} className="font-semibold text-leaf underline">
                No bill nearby? Try a sample
              </button>
              <span className="text-slate-400">Photo is not stored</span>
            </div>
          </div>
        </section>

        <div ref={resultsRef} className="scroll-mt-6">
          {result && <Results bill={result} lang={resultLang} isSample={isSample} />}
        </div>

        <section className="mt-20 grid gap-4 md:grid-cols-2">
          <h2 className="text-2xl font-extrabold md:col-span-2">How it works &amp; privacy</h2>
          {[
            [
              '1. Read',
              'Your photo is shrunk in your browser and sent to Google Gemini, which reads the bill into structured data: every charge, your meter readings and your usage history.',
            ],
            [
              '2. Check',
              'The AI is told to report only numbers printed on the bill, never to invent tariff rates, and to say when something is unreadable. Totals and subsidies are handled separately so nothing is counted twice.',
            ],
            [
              '3. Explain',
              'You get plain-language explanations in English, Urdu or Roman Urdu, alerts worth checking, and tips based on your own usage.',
            ],
            [
              'Your privacy',
              'BillSamjho never reads out or keeps your name, address, reference number or meter number, and has no database. The photo is processed by Google Gemini only to read it. You can cover personal details before taking the photo.',
            ],
          ].map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-slate-600">{text}</p>
            </div>
          ))}
          <p className="text-sm text-slate-500 md:col-span-2">
            Limits: AI can misread blurry photos, and electricity rules change often. BillSamjho is a guide, not an official statement from your
            electricity company.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        BillSamjho explains bills with AI and can make mistakes. Always confirm with your electricity company before paying or disputing.
        <br />
        Built by Aamash Aziz for Silicon Valley Buildathon &amp; SLAY HACKS 2026.
      </footer>
    </div>
  )
}
