import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import Logo from '../ui/Logo'
import { useAuthStore } from '../../store/authStore'

const NAV = [
  { href: '#demo', label: 'See it work' },
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
]
export function Nav() {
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
