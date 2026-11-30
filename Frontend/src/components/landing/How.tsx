import { wrap } from './shared'


const STEPS = [
  { title: 'Log the trade',       text: 'Symbol, prices, quantity and dates. Your estimated P&L updates as you type.' },
  { title: 'Tag how you felt',    text: 'Pick your emotion before and after, a conviction score from 1 to 10, and any mistake you made.' },
  { title: 'Review what repeats', text: 'Your dashboard ranks your costliest mistakes and shows win rate, profit factor and streaks.' },
  { title: 'Turn it into a rule', text: 'Write the rule that would have prevented it. EdgeLedger warns you the next time you drift.' },
]

export function How() {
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
