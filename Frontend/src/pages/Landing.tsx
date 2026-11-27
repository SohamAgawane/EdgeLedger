import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Menu, X, Plus, Minus } from 'lucide-react'
import Logo from '../components/ui/Logo'
import EmotionPill from '../components/trade/EmotionPill'
import PnlBadge from '../components/trade/PnlBadge'
import { useAuthStore } from '../store/authStore'
import { emotionColor, fCurrency, fCompact, labelMap } from '../utils/formatters'

/* ------------------------------------------------------------------ */
/* Illustrative sample trades for the interactive demo. Every number   */
/* in the demo is computed from this list. They are not real results.  */
/* ------------------------------------------------------------------ */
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

const wrap = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'
const NAV = [
  { href: '#demo', label: 'See it work' },
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
]

/* ------------------------------ Nav -------------------------------- */
function Nav() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const [open, setOpen] = useState(false)
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 h-[76px] grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center">
        <Link to="/" aria-label="EdgeLedger home" className="justify-self-start"><Logo /></Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-9 text-[13.5px]" style={{ color: 'rgba(255,255,255,.86)' }}>
          {NAV.map((l) => <a key={l.href} href={l.href} className="hover:text-white transition-colors">{l.label}</a>)}
        </nav>

        <div className="hidden md:flex items-center gap-5 justify-self-end">
          {isLoggedIn ? (
            <Link to="/dashboard" className="m-btn m-btn-dark m-btn-sm">Open dashboard <ArrowRight size={14} /></Link>
          ) : (
            <>
              <Link to="/login" className="text-[13.5px] hover:text-white transition-colors" style={{ color: 'rgba(255,255,255,.86)' }}>Log in</Link>
              <Link to="/register" className="m-btn m-btn-dark m-btn-sm">Sign up</Link>
            </>
          )}
        </div>

        <button className="md:hidden justify-self-end w-10 h-10 -mr-2 flex items-center justify-center text-white" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="md:hidden mx-5 sm:mx-8 p-5 rounded-md" style={{ background: 'rgba(5,5,5,.98)', border: '1px solid var(--border)' }}>
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-3 text-[16px] text-white" style={{ borderBottom: '1px solid var(--border)' }}>{l.label}</a>
            ))}
          </nav>
          <div className="mt-5 flex gap-3">
            {isLoggedIn ? (
              <Link to="/dashboard" className="m-btn m-btn-light flex-1">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="m-btn m-btn-dark flex-1">Log in</Link>
                <Link to="/register" className="m-btn m-btn-light flex-1">Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

/* ------------------------------ Hero ------------------------------- */
const LOGGED_FIELDS = ['Emotion before and after', 'Conviction, 1 to 10', 'Mistake category', 'Sector', 'Notes']

function Hero() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  return (
    <section className="relative isolate overflow-hidden flex flex-col min-h-[max(100svh,700px)]" style={{ background: '#050505' }}>
      <picture>
        <source media="(max-width: 800px)" srcSet="/img/hero-800.webp" type="image/webp" />
        <source media="(max-width: 1280px)" srcSet="/img/hero-1280.webp" type="image/webp" />
        <img src="/img/hero-2048.webp" alt="" width={2048} height={1536} {...({ fetchpriority: 'high' } as object)} decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[28%_62%] sm:object-[50%_60%]" />
      </picture>
      {/* Light global dim for text legibility, then a long fall into the black page below. */}
      <div aria-hidden className="absolute inset-0 -z-10"
        style={{ background: 'linear-gradient(to bottom, rgba(5,5,5,.42) 0%, rgba(5,5,5,.14) 30%, rgba(5,5,5,.06) 48%, rgba(5,5,5,.5) 74%, rgba(5,5,5,.94) 92%, #050505 100%)' }} />

      <Nav />

      <div className={`${wrap} relative flex-1 flex flex-col items-center text-center pt-[clamp(120px,19vh,200px)]`}>
        <p className="m-rise text-[12.5px] px-3 py-1 rounded-full" style={{ background: 'rgba(5,5,5,.34)', border: '1px solid rgba(255,255,255,.18)', color: 'rgba(255,255,255,.9)' }}>
          A trading journal for Indian equities
        </p>

        <h1 className="m-rise mt-6 font-display text-white text-[clamp(44px,6vw,86px)] leading-[0.96] tracking-[-0.025em] max-w-[13ch] sm:max-w-none [text-wrap:balance]"
          style={{ animationDelay: '.08s', textShadow: '0 2px 40px rgba(0,0,0,.28)' }}>
          Your P&amp;L shows what happened.<br className="hidden sm:block" /> EdgeLedger shows <em>why</em>.
        </h1>

        <p className="m-rise mt-7 max-w-[560px] text-[16px] sm:text-[17.5px] leading-[1.55]" style={{ animationDelay: '.16s', color: 'rgba(255,255,255,.88)', textShadow: '0 1px 20px rgba(0,0,0,.35)' }}>
          Tag the emotion behind every trade, then see which feelings, habits and broken rules actually cost you money.
        </p>

        <div className="m-rise mt-9 flex flex-col sm:flex-row gap-3 w-full sm:w-auto" style={{ animationDelay: '.24s' }}>
          <Link to={isLoggedIn ? '/dashboard' : '/register'} className="m-btn m-btn-dark">{isLoggedIn ? 'Open dashboard' : 'Create your account'}</Link>
          <a href="#demo" className="m-btn m-btn-light">See how it works</a>
        </div>
        <p className="m-rise mt-4 text-[13px]" style={{ animationDelay: '.3s', color: 'rgba(255,255,255,.72)' }}>
          Log a trade in under a minute, or import your history from a CSV.
        </p>
      </div>

      {/* Genuine product facts in the place a logo strip would sit: what is recorded on every trade. */}
      <div className={`${wrap} relative pb-9 sm:pb-12 pt-24`}>
        <p className="text-center m-eyebrow mb-4" style={{ color: 'rgba(255,255,255,.5)' }}>Recorded on every trade</p>
        <ul className="flex flex-wrap justify-center gap-x-9 gap-y-2 text-[14px]" style={{ color: 'rgba(255,255,255,.62)' }}>
          {LOGGED_FIELDS.map((f) => <li key={f}>{f}</li>)}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------- Product intro + grid -------------------- */
function Feature({ className = '', img, alt, w, h, title, text, imgW, height }: {
  className?: string; img: string; alt: string; w: number; h: number; title: string; text: string; imgW: string; height: string
}) {
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-lg ${className}`} style={{ background: '#111923', border: '1px solid var(--border)' }}>
      <div className="relative overflow-hidden" style={{ height, WebkitMaskImage: 'linear-gradient(to bottom, #000 66%, transparent 100%)', maskImage: 'linear-gradient(to bottom, #000 66%, transparent 100%)' }}>
        <img src={img} alt={alt} width={w} height={h} loading="lazy" decoding="async"
          className={`absolute top-5 left-5 max-w-none h-auto rounded-t-md transition-transform duration-500 ease-out group-hover:-translate-y-1 ${imgW}`}
          style={{ boxShadow: '0 0 0 1px var(--border)' }} />
      </div>
      <div className="px-6 pb-7 pt-1">
        <h3 className="text-[17px] font-medium text-white">{title}</h3>
        <p className="mt-1.5 text-[14.5px] leading-[1.55] max-w-[46ch]" style={{ color: 'var(--text3)' }}>{text}</p>
      </div>
    </article>
  )
}

function Intro() {
  return (
    <section id="features" className="scroll-mt-10 pt-[clamp(88px,14vw,168px)] pb-[clamp(72px,10vw,128px)]" style={{ background: '#050505' }}>
      <div className={wrap}>
        <div className="text-center mx-auto max-w-[760px]">
          <h2 className="font-display text-white text-[clamp(38px,5.4vw,68px)] leading-[1.02] tracking-[-0.02em]">
            Every trade, tagged.<br />Every leak, priced.
          </h2>
          <p className="mt-6 mx-auto max-w-[520px] text-[16px] leading-[1.6]" style={{ color: 'var(--text2)' }}>
            What you log, the emotion, the conviction, the mistake and the sector, becomes the analytics that show where your money actually goes.
          </p>
        </div>

        <div className="mt-[clamp(56px,7vw,96px)] grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          <Feature className="lg:col-span-2" height="268px" imgW="w-[calc(100%-2.5rem)]" img="/img/app-pnl.webp" w={960} h={780}
            alt="EdgeLedger dashboard: net P&L with a cumulative equity curve" title="The curve behind the number"
            text="Net P&L, average per trade and a running equity curve across your closed trades." />
          <Feature className="lg:col-span-2" height="268px" imgW="w-[calc(100%-2.5rem)]" img="/img/app-mistakes.webp" w={960} h={714}
            alt="EdgeLedger dashboard: a donut chart of repeated trading mistakes" title="The mistakes you repeat"
            text="Tag each mistake as you log it and see which one shows up most." />
          <Feature className="lg:col-span-2" height="268px" imgW="w-[calc(100%-2.5rem)]" img="/img/app-rules.webp" w={960} h={814}
            alt="EdgeLedger rules page with four active trading rules" title="Rules that warn you in the moment"
            text="Daily trade limit, capital per trade, a time cutoff and a revenge-trade check. You get a warning. Nothing is blocked." />
          <Feature className="lg:col-span-3" height="272px" imgW="w-[200%] lg:w-[calc(100%-2.5rem)]" img="/img/app-patterns.webp" w={1560} h={712}
            alt="EdgeLedger analytics: sector and weekday performance bar charts" title="Patterns by sector and weekday"
            text="Average P&L per trade for every sector and weekday, plus conviction and capital concentration, flagged above 30%." />
          <Feature className="md:col-span-2 lg:col-span-3" height="272px" imgW="w-[200%] md:w-[calc(100%-1.25rem)]" img="/img/app-journal.webp" w={1648} h={816}
            alt="EdgeLedger trade journal table with emotion tags and P&L" title="A journal with the feeling attached"
            text="Every trade keeps its emotion, mistake and conviction beside the P&L. Import past trades from a CSV." />
        </div>

        <p className="mt-10 text-center text-[14px] max-w-[640px] mx-auto leading-relaxed" style={{ color: 'var(--text3)' }}>
          Also included: a watchlist that keeps the reason you saved each symbol. Screens above show sample data.
        </p>
      </div>
    </section>
  )
}

/* --------------------------- Interactive demo ---------------------- */
function EmotionDemo() {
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

/* ---------------------------- How it works ------------------------- */
const STEPS = [
  { title: 'Log the trade',       text: 'Symbol, prices, quantity and dates. Your estimated P&L updates as you type.' },
  { title: 'Tag how you felt',    text: 'Pick your emotion before and after, a conviction score from 1 to 10, and any mistake you made.' },
  { title: 'Review what repeats', text: 'Your dashboard ranks your costliest mistakes and shows win rate, profit factor and streaks.' },
  { title: 'Turn it into a rule', text: 'Write the rule that would have prevented it. EdgeLedger warns you the next time you drift.' },
]

function How() {
  return (
    <section id="how" className="scroll-mt-10 py-[clamp(72px,10vw,128px)]" style={{ background: '#050505', borderTop: '1px solid var(--border)' }}>
      <div className={wrap}>
        <h2 className="font-display text-white text-[clamp(36px,4.6vw,56px)] leading-[1.03] tracking-[-0.02em] max-w-[620px]">
          A loop you can run in five minutes after the close.
        </h2>
        <ol className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {STEPS.map((s, i) => (
            <li key={s.title} className="pt-5" style={{ borderTop: '1px solid var(--border2)' }}>
              <span className="font-display text-[34px] leading-none" style={{ color: 'var(--sunrise)' }}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-5 text-[17px] font-medium text-white">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-[1.6]" style={{ color: 'var(--text3)' }}>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* -------------------------------- FAQ ------------------------------ */
const FAQ = [
  { q: 'Does EdgeLedger connect to my broker?', a: 'Not yet. You can log a trade in under a minute, or import your history from a CSV file.' },
  { q: 'Will the rules stop me from placing trades?', a: 'No. EdgeLedger is a journal, not a trading platform. Rules show you a warning when a logged trade breaks one, and the decision stays yours.' },
  { q: 'Which markets and currency does it use?', a: 'Amounts are shown in Indian rupees, and sectors follow common Indian market groupings. You can log any equity symbol you trade.' },
  { q: 'Is this investment advice?', a: 'No. EdgeLedger helps you review your own past behavior. It does not recommend trades or predict markets.' },
]

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="scroll-mt-10 py-[clamp(72px,10vw,128px)]" style={{ background: '#050505', borderTop: '1px solid var(--border)' }}>
      <div className={`${wrap} grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-10 lg:gap-24`}>
        <h2 className="font-display text-white text-[clamp(36px,4.6vw,56px)] leading-[1.03] tracking-[-0.02em]">Questions traders ask first</h2>
        <div style={{ borderTop: '1px solid var(--border2)' }}>
          {FAQ.map((f, i) => {
            const on = open === i
            return (
              <div key={f.q} style={{ borderBottom: '1px solid var(--border2)' }}>
                <h3>
                  <button onClick={() => setOpen(on ? null : i)} aria-expanded={on} aria-controls={`faq-${i}`}
                    className="w-full flex items-center justify-between gap-4 py-5 text-left">
                    <span className="text-[17px] text-white">{f.q}</span>
                    <span className="shrink-0" style={{ color: 'var(--text3)' }}>{on ? <Minus size={18} /> : <Plus size={18} />}</span>
                  </button>
                </h3>
                {on && <p id={`faq-${i}`} className="pb-6 -mt-1 text-[15.5px] leading-[1.6] max-w-[620px]" style={{ color: 'var(--text2)' }}>{f.a}</p>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------- Closing CTA + footer ----------------- */
function Cta() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  return (
    <section className="relative isolate overflow-hidden" style={{ background: '#050505' }}>
      <img src="/img/hero-1280.webp" alt="" aria-hidden width={1280} height={960} loading="lazy" decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_82%]" />
      <div aria-hidden className="absolute inset-0 -z-10"
        style={{ background: 'linear-gradient(to bottom, #050505 0%, rgba(5,5,5,.55) 30%, rgba(5,5,5,.4) 60%, #050505 100%)' }} />
      <div className={`${wrap} text-center py-[clamp(110px,16vw,220px)]`}>
        <h2 className="font-display text-white text-[clamp(40px,6vw,80px)] leading-[1] tracking-[-0.025em] max-w-[17ch] mx-auto [text-wrap:balance]">
          Find your leaks before the next trade does.
        </h2>
        <p className="mt-6 text-[16.5px]" style={{ color: 'rgba(255,255,255,.82)' }}>Start with the trades you already have. The patterns are usually there.</p>
        <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to={isLoggedIn ? '/dashboard' : '/register'} className="m-btn m-btn-light">{isLoggedIn ? 'Open dashboard' : 'Create your account'}</Link>
          {!isLoggedIn && <Link to="/login" className="m-btn m-btn-dark">Log in</Link>}
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer style={{ background: '#050505', borderTop: '1px solid var(--border)' }}>
      <div className={`${wrap} py-10 flex flex-col sm:flex-row gap-6 sm:items-center justify-between`}>
        <div>
          <Logo size={24} />
          <p className="mt-3 text-[13px] max-w-[460px] leading-relaxed" style={{ color: 'var(--text3)' }}>
            EdgeLedger is a journaling and analytics tool. It does not provide investment advice. Trades and screens on this page are illustrative samples.
          </p>
        </div>
        <div className="flex items-center gap-6 text-[14px]" style={{ color: 'var(--text2)' }}>
          <Link to="/login" className="hover:text-white transition-colors">Log in</Link>
          <Link to="/register" className="hover:text-white transition-colors">Sign up</Link>
          <span style={{ color: 'var(--text3)' }}>© {new Date().getFullYear()} EdgeLedger</span>
        </div>
      </div>
    </footer>
  )
}

export default function Landing() {
  // The marketing site is always dark, so keep overscroll areas black too.
  useEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = '#050505'
    return () => { document.body.style.background = prev }
  }, [])

  return (
    <div className="dark" style={{ background: '#050505', color: 'var(--text)' }}>
      <main>
        <Hero />
        <Intro />
        <EmotionDemo />
        <How />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  )
}
