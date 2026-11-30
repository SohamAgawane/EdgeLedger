import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { wrap } from './shared'
import { Nav } from './Nav'


const LOGGED_FIELDS = ['Emotion before and after', 'Conviction Score: 1 to 10', 'Mistake category', 'Sector', 'Notes']

export function Hero() {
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
