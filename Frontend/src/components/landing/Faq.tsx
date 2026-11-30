import { useState } from 'react'
import { Plus, Minus } from 'lucide-react'
import { wrap } from './shared'


const FAQ = [
  { q: 'Does EdgeLedger connect to my broker?', a: 'Not yet. You can log a trade in under a minute, or import your history from a CSV file.' },
  { q: 'Will the rules stop me from placing trades?', a: 'No. EdgeLedger is a journal, not a trading platform. Rules show you a warning when a logged trade breaks one, and the decision stays yours.' },
  { q: 'Which markets and currency does it use?', a: 'Amounts are shown in Indian rupees, and sectors follow common Indian market groupings. You can log any equity symbol you trade.' },
  { q: 'Is this investment advice?', a: 'No. EdgeLedger helps you review your own past behavior. It does not recommend trades or predict markets.' },
]

export function Faq() {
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
