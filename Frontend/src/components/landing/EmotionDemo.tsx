import { useState } from 'react'
import EmotionPill from '../trade/EmotionPill'
import PnlBadge from '../trade/PnlBadge'
import { emotionColor, fCurrency, fCompact, labelMap } from '../../utils/formatters'
import { wrap } from './shared'

/* Illustrative sample trades. Every number in the demo is computed from this list; none are real results. */

const SAMPLE = [
  { symbol: 'RELIANCE',   emotion: 'calm',      mistake: 'none',               pnl:  4200 },
  { symbol: 'HDFCBANK',   emotion: 'confident', mistake: 'none',               pnl:  3100 },
  { symbol: 'ADANIENT',   emotion: 'fomo',      mistake: 'fomo_entry',         pnl: -5600 },
  { symbol: 'INFY',       emotion: 'calm',      mistake: 'none',               pnl:  2400 },
  { symbol: 'TATAMOTORS', emotion: 'revenge',   mistake: 'revenge_trade',      pnl: -7800 },
  { symbol: 'SBIN',       emotion: 'confident', mistake: 'none',               pnl:  1900 },
  { symbol: 'ZOMATO',     emotion: 'fomo',      mistake: 'chasing_news',       pnl: -3900 },
  { symbol: 'ITC',        emotion: 'calm',      mistake: 'none',               pnl:  1500 },
  { symbol: 'PAYTM',      emotion: 'greedy',    mistake: 'oversized_position', pnl: -4300 },
  { symbol: 'LT',         emotion: 'confident', mistake: 'none',               pnl:  3600 },
  { symbol: 'BAJFINANCE', emotion: 'revenge',   mistake: 'revenge_trade',      pnl: -6100 },
  { symbol: 'TCS',        emotion: 'calm',      mistake: 'none',               pnl:  2800 },
]
const EMOTIONS = ['calm', 'confident', 'greedy', 'fomo', 'revenge'] as const

export function EmotionDemo() {
  const [active, setActive] = useState<string>('all')
  const matches = (e: string) => active === 'all' || e === active
  const subset = SAMPLE.filter((t) => matches(t.emotion))
  const total = subset.reduce((a, t) => a + t.pnl, 0)
  const avg = subset.length ? total / subset.length : 0
  const totalFor = (e: string) => SAMPLE.filter((t) => t.emotion === e).reduce((a, t) => a + t.pnl, 0)

  return (
    <section id="demo" className="scroll-mt-10 py-[clamp(72px,10vw,128px)]" style={{ background: '#050505', borderTop: '1px solid var(--border)' }}>
      <div className={`${wrap} grid lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] gap-12 lg:gap-20 items-start`}>
        <div className="lg:sticky lg:top-12">
          <p className="m-eyebrow mb-5">See it work</p>
          <h2 className="font-display text-white text-[clamp(36px,4.6vw,56px)] leading-[1.03] tracking-[-0.02em]">
            Every emotion has a price. Pick one.
          </h2>
          <p className="mt-5 text-[16px] leading-[1.6]" style={{ color: 'var(--text2)' }}>
            Twelve sample trades. Filter by the emotion tagged before entry and watch the total change. Your own journal does this for every trade you log.
          </p>
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter sample trades by emotion">
            <button onClick={() => setActive('all')} aria-pressed={active === 'all'}
              className="px-3.5 py-2 rounded text-[13.5px] font-medium transition-colors"
              style={{ border: '1px solid', borderColor: active === 'all' ? '#fff' : 'var(--border2)', background: active === 'all' ? '#fff' : 'transparent', color: active === 'all' ? '#050505' : '#fff' }}>
              All trades
            </button>
            {EMOTIONS.map((e) => {
              const on = active === e, t = totalFor(e), c = emotionColor[e]
              return (
                <button key={e} onClick={() => setActive(on ? 'all' : e)} aria-pressed={on}
                  className="flex items-center gap-2 px-3 py-2 rounded text-[13.5px] font-medium transition-colors"
                  style={{ border: '1px solid', borderColor: on ? c : 'var(--border2)', background: on ? `color-mix(in srgb, ${c} 14%, transparent)` : 'transparent', color: '#fff' }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: c }} />
                  {labelMap[e]}
                  <span className="mono text-[12px]" style={{ color: t >= 0 ? 'var(--profit)' : 'var(--loss)' }}>{fCompact(t)}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-lg overflow-hidden" style={{ background: '#111923', border: '1px solid var(--border)' }}>
          <div className="grid grid-cols-3 text-center" style={{ borderBottom: '1px solid var(--border)' }}>
            {[
              { l: 'Trades', v: String(subset.length), c: '#fff' },
              { l: 'Total P&L', v: fCurrency(total), c: total >= 0 ? 'var(--profit)' : 'var(--loss)' },
              { l: 'Average per trade', v: fCurrency(avg), c: avg >= 0 ? 'var(--profit)' : 'var(--loss)' },
            ].map((s, i) => (
              <div key={s.l} className="py-4 px-2" style={{ borderLeft: i ? '1px solid var(--border)' : 'none' }}>
                <p className="text-[12.5px]" style={{ color: 'var(--text3)' }}>{s.l}</p>
                <p className="mono text-[17px] sm:text-[22px] font-medium mt-0.5" style={{ color: s.c }}>{s.v}</p>
              </div>
            ))}
          </div>
          <ul>
            {SAMPLE.map((t, i) => (
              <li key={i} className="flex items-center gap-3 px-4 sm:px-5 py-3 transition-opacity duration-200"
                style={{ opacity: matches(t.emotion) ? 1 : 0.26, borderBottom: i < SAMPLE.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <span className="mono text-[13px] font-medium w-[104px] shrink-0 text-white">{t.symbol}</span>
                <span className="shrink-0"><EmotionPill emotion={t.emotion} /></span>
                <span className="hidden sm:block text-[12.5px] flex-1 truncate" style={{ color: 'var(--text3)' }}>{t.mistake !== 'none' ? labelMap[t.mistake] : ''}</span>
                <span className="ml-auto sm:ml-0"><PnlBadge pnl={t.pnl} /></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
