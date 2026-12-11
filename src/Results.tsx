import { useState } from 'react'
import type { BillResult, Category, Lang } from './types'
import { rs } from './image'

const CAT: Record<Category, { label: string; color: string }> = {
  energy: { label: 'Electricity used', color: '#facc15' },
  adjustment: { label: 'Adjustments & surcharges', color: '#fb923c' },
  tax: { label: 'Taxes', color: '#f87171' },
  fixed: { label: 'Fixed charges', color: '#a78bfa' },
  arrears: { label: 'Arrears / past dues', color: '#ef4444' },
  credit: { label: 'Subsidy / credit', color: '#10b981' },
  other: { label: 'Other', color: '#94a3b8' },
}

const SEV = {
  critical: { box: 'border-red-200 bg-red-50', dot: 'bg-red-500' },
  warning: { box: 'border-amber-200 bg-amber-50', dot: 'bg-amber-500' },
  info: { box: 'border-sky-200 bg-sky-50', dot: 'bg-sky-500' },
}

const QUESTIONS: Record<Lang, string[]> = {
  en: ['Why is my bill high this month?', 'How do I stay under 200 units?', 'Can I get the income tax removed?'],
  roman: ['Is mahine bill itna zyada kyun hai?', '200 units se neeche kaise rahun?', 'FPA kya hota hai?'],
  ur: ['اس مہینے بل زیادہ کیوں ہے؟', '200 یونٹ سے کم کیسے رہوں؟', 'ایف پی اے کیا ہے؟'],
}

export default function Results({ bill, lang, isSample }: { bill: BillResult; lang: Lang; isSample: boolean }) {
  const ur = lang === 'ur'
  const textCls = ur ? 'urdu' : ''
  const dir = ur ? 'rtl' : 'ltr'

  if (!bill.isElectricityBill) {
    return (
      <section className="mt-12 rounded-3xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-xl font-bold">That doesn't look like an electricity bill</h2>
        <p className={`mt-2 text-slate-700 ${textCls}`} dir={dir}>
          {bill.readabilityNote || 'Please upload a clear photo of the front side of your bijli bill.'}
        </p>
      </section>
    )
  }

  // Credits (subsidies) show as negative lines; the share bar only counts what you pay for.
  const charges = bill.charges
    .filter((c) => c.amount !== 0)
    .map((c) => (c.category === 'credit' ? { ...c, amount: -Math.abs(c.amount) } : c))
  const costs = charges.filter((c) => c.amount > 0 && c.category !== 'credit')
  const chargesTotal = costs.reduce((s, c) => s + c.amount, 0) || 1
  const byCat = Object.entries(
    costs.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.category]: (acc[c.category] || 0) + c.amount }), {}),
  ).sort((a, b) => b[1] - a[1]) as [Category, number][]
  const credits = charges.filter((c) => c.amount < 0).reduce((s, c) => s + c.amount, 0)
  // Drop history values that are clearly misread (far outside this home's normal range).
  const rawHistory = bill.history.filter((h) => h.units != null && (h.units as number) >= 0)
  const sorted = rawHistory.map((h) => h.units as number).sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0
  const history = rawHistory.filter((h) => !median || (h.units as number) <= Math.max(median * 6, 1500))
  const maxUnits = Math.max(200, ...history.map((h) => h.units || 0))

  return (
    <section className="mt-14 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold">Your bill, explained</h2>
          <p className="text-slate-500">
            {[bill.company, bill.billMonth, bill.tariff].filter(Boolean).join(' · ')}
          </p>
        </div>
        {isSample && (
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">Sample bill · made-up numbers</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Pay by due date" value={rs(bill.totalPayable)} strong />
        <Stat label="Due date" value={bill.dueDate || '—'} />
        <Stat label="Units used" value={bill.unitsConsumed != null ? `${bill.unitsConsumed}` : '—'} warn={(bill.unitsConsumed || 0) > 200} />
        <Stat label="After due date" value={rs(bill.payableAfterDueDate)} />
      </div>

      <div className={`rounded-3xl bg-ink p-6 text-lg leading-relaxed text-white ${textCls}`} dir={dir}>
        {bill.summary}
      </div>

      {bill.alerts.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {bill.alerts.map((a, i) => (
            <div key={i} className={`rounded-2xl border p-4 ${SEV[a.severity]?.box || SEV.info.box}`} dir={dir}>
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${SEV[a.severity]?.dot || SEV.info.dot}`} />
                <h3 className={`font-bold ${textCls}`}>{a.title}</h3>
              </div>
              <p className={`mt-1 text-slate-700 ${textCls}`}>{a.detail}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-bold">Where your money goes</h3>
        <div className="mt-4 flex h-5 w-full overflow-hidden rounded-full">
          {byCat.map(([cat, amt]) => (
            <div key={cat} style={{ width: `${(amt / chargesTotal) * 100}%`, background: CAT[cat]?.color || CAT.other.color }} title={CAT[cat]?.label} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          {byCat.map(([cat, amt]) => (
            <span key={cat} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: CAT[cat]?.color || CAT.other.color }} />
              {CAT[cat]?.label || cat}: {Math.round((amt / chargesTotal) * 100)}%
            </span>
          ))}
        </div>
        {credits < 0 && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
            Subsidies and credits saved you {rs(-credits)} this month.
          </p>
        )}

        <ul className="mt-6 divide-y divide-slate-100">
          {charges.map((c, i) => (
            <li key={i} className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CAT[c.category]?.color || CAT.other.color }} />
                  <span className="font-semibold">{c.name}</span>
                  {c.flag === 'check' && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">worth checking</span>
                  )}
                </div>
                <span className={`shrink-0 font-bold tabular-nums ${c.amount < 0 ? 'text-emerald-700' : ''}`}>
                  {c.amount < 0 ? `− ${rs(-c.amount)}` : rs(c.amount)}
                </span>
              </div>
              <p className={`mt-1 text-slate-600 ${textCls}`} dir={dir}>
                {c.explanation}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {history.length > 1 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold">Units by month</h3>
            <p className="text-sm text-slate-500">Dashed line = 200 units</p>
            <div className="relative mt-8 flex h-40 items-end gap-2">
              <div
                className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-red-400"
                style={{ bottom: `${(200 / maxUnits) * 100}%` }}
              />
              {history.map((h, i) => (
                <div
                  key={i}
                  className={`relative flex-1 rounded-t-md ${i === history.length - 1 ? 'bg-ink' : (h.units || 0) > 200 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                  style={{ height: `${((h.units || 0) / maxUnits) * 100}%` }}
                >
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold tabular-nums">{h.units}</span>
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2">
              {history.map((h, i) => (
                <span key={i} className="flex-1 text-center text-[11px] text-slate-500">
                  {h.month}
                </span>
              ))}
            </div>
          </div>
        )}

        {bill.tips.length > 0 && (
          <div className={`rounded-3xl border border-emerald-200 bg-emerald-50 p-6 ${history.length > 1 ? '' : 'md:col-span-2'}`} dir={dir}>
            <h3 className="text-lg font-bold">How to lower next month's bill</h3>
            <ul className="mt-3 space-y-2">
              {bill.tips.map((t, i) => (
                <li key={i} className={`flex gap-2 text-slate-800 ${textCls}`}>
                  <span>💡</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {bill.readabilityNote && (
        <p className={`rounded-2xl bg-slate-100 p-4 text-sm text-slate-600 ${textCls}`} dir={dir}>
          {bill.readabilityNote}
        </p>
      )}

      <Ask bill={bill} lang={lang} />
    </section>
  )
}

function Stat({ label, value, strong, warn }: { label: string; value: string; strong?: boolean; warn?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${strong ? 'border-bolt-deep bg-bolt' : warn ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p>
    </div>
  )
}

function Ask({ bill, lang }: { bill: BillResult; lang: Lang }) {
  const [q, setQ] = useState('')
  const [chat, setChat] = useState<{ q: string; a: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ur = lang === 'ur'

  async function ask(question: string) {
    const text = question.trim()
    if (!text || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bill, question: text, lang }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not get an answer.')
      setChat((c) => [...c, { q: text, a: data.answer }])
      setQ('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not get an answer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6">
      <h3 className="text-lg font-bold">Ask about this bill</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {QUESTIONS[lang].map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className={`rounded-full border border-slate-200 px-3 py-1.5 text-sm hover:border-slate-400 ${ur ? 'urdu' : ''}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {chat.map((m, i) => (
          <div key={i} className="space-y-2">
            <p className={`ml-auto w-fit max-w-[85%] rounded-2xl bg-ink px-4 py-2 text-white ${ur ? 'urdu' : ''}`} dir={ur ? 'rtl' : 'ltr'}>
              {m.q}
            </p>
            <p className={`w-fit max-w-[90%] whitespace-pre-line rounded-2xl bg-slate-100 px-4 py-3 text-slate-800 ${ur ? 'urdu' : ''}`} dir={ur ? 'rtl' : 'ltr'}>
              {m.a.split('**').map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part))}
            </p>
          </div>
        ))}
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          ask(q)
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          dir={ur ? 'rtl' : 'ltr'}
          placeholder={ur ? 'اپنا سوال لکھیں' : 'Type your question…'}
          className={`min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-slate-500 ${ur ? 'urdu' : ''}`}
        />
        <button disabled={loading || !q.trim()} className="rounded-xl bg-ink px-5 font-semibold text-white disabled:opacity-50">
          {loading ? '…' : 'Ask'}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
