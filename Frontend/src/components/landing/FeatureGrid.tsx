import { wrap } from './shared'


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

export function Intro() {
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
