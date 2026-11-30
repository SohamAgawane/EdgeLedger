import { Link } from 'react-router-dom'
import Logo from '../ui/Logo'
import { useAuthStore } from '../../store/authStore'
import { wrap } from './shared'


export function Cta() {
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

export function Footer() {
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
