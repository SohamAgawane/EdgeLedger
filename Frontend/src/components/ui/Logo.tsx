/* Mark: a ledger line that rises and ends on a single point. Inherits colour from the surrounding text. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" fill="none">
      <rect x="1.5" y="1.5" width="29" height="29" rx="3" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M7 22.5 13 16l4.2 3.6L24 10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="10.5" r="2.4" fill="var(--sunrise)" />
    </svg>
  )
}

export default function Logo({ size = 28, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" style={{ color: 'var(--text)' }}>
      <LogoMark size={size} />
      {withText && <span className="font-display text-[23px] leading-none tracking-[-0.01em]">EdgeLedger</span>}
    </span>
  )
}
