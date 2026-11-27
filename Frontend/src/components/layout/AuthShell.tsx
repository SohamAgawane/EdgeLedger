import { Link } from 'react-router-dom'
import { Brain, ShieldCheck, BarChart3, ArrowLeft } from 'lucide-react'
import Logo from '../ui/Logo'
import ThemeToggle from '../ui/ThemeToggle'

const POINTS = [
  { icon: Brain,       title: 'Tag the feeling behind every trade', text: 'Confident, fearful, FOMO or revenge. See what each one costs you.' },
  { icon: ShieldCheck, title: 'Write rules, get warned',            text: 'Position size, daily trade count, time cutoffs and revenge-trade checks.' },
  { icon: BarChart3,   title: 'Find your pattern',                  text: 'Sector, weekday, conviction and holding-period analytics from your own data.' },
]

export default function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]" style={{ background: 'var(--bg)' }}>
      <div className="flex flex-col px-5 sm:px-10 py-6">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="EdgeLedger home"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Link to="/" className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-medium px-2 hover:underline" style={{ color: 'var(--text2)' }}>
              <ArrowLeft size={14} /> Back to home
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1 className="font-display text-[44px] leading-[1.04] mb-3" style={{ color: 'var(--text)' }}>{title}</h1>
            <p className="text-[15px] mb-8" style={{ color: 'var(--text2)' }}>{subtitle}</p>
            {children}
            <p className="text-[14px] mt-6" style={{ color: 'var(--text2)' }}>{footer}</p>
          </div>
        </div>
      </div>

      {/* Image panel: always dark, same photograph as the home page hero. */}
      <aside className="dark hidden lg:flex relative overflow-hidden flex-col justify-between p-12 xl:p-16" style={{ background: '#050505', color: 'var(--text)' }}>
        <img src="/img/hero-1280.webp" alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: '45% 30%' }} />
        <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(5,5,5,.15) 0%, rgba(5,5,5,.35) 35%, rgba(5,5,5,.88) 72%, #050505 100%)' }} />

        <h2 className="relative font-display text-[52px] xl:text-[60px] leading-[1.02] max-w-[460px]" style={{ color: '#fff', textShadow: '0 2px 30px rgba(0,0,0,.25)' }}>
          Know your edge.<br />Fix your leaks.
        </h2>

        <div className="relative max-w-[460px]">
          <ul className="space-y-5">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <Icon size={18} className="mt-[3px] shrink-0" style={{ color: 'var(--sunrise)' }} />
                <div>
                  <p className="font-medium text-[15px]" style={{ color: '#fff' }}>{title}</p>
                  <p className="text-[14px] mt-0.5 leading-relaxed" style={{ color: 'var(--text2)' }}>{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 pt-5 text-[14px] leading-relaxed" style={{ borderTop: '1px solid var(--border2)', color: 'var(--text2)' }}>
            <span className="m-eyebrow block mb-2">Example insight</span>
            Trades tagged <span style={{ color: 'var(--loss)' }}>FOMO</span> lost an average of{' '}
            <span className="mono" style={{ color: 'var(--loss)' }}>₹4,750</span>, while <span style={{ color: 'var(--profit)' }}>calm</span> entries made{' '}
            <span className="mono" style={{ color: 'var(--profit)' }}>₹2,725</span>.
          </p>
        </div>
      </aside>
    </div>
  )
}
