import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react'
import Modal from '../ui/Modal'
import type { ImportResult } from '../../api/trades'

interface Props { result: ImportResult | null; onClose: () => void }

const FIELD_LABELS: Record<string, string> = {
  symbol: 'Stock', quantity: 'Quantity', buyPrice: 'Buy price', sellPrice: 'Sell price', price: 'Price',
  side: 'Buy/Sell', entryDate: 'Entry date', exitDate: 'Exit date', tradeDate: 'Date', isOpen: 'Status',
  sector: 'Sector', emotionBefore: 'Emotion before', emotionAfter: 'Emotion after',
  mistakeCategory: 'Mistake', convictionScore: 'Conviction', notes: 'Notes',
}

export default function ImportResultModal({ result, onClose }: Props) {
  const r = result
  const ok = !!r && r.imported > 0
  const Icon = ok ? (r!.failed ? AlertTriangle : CheckCircle2) : XCircle
  const color = ok ? (r!.failed ? 'var(--warn, #d9a441)' : 'var(--brand)') : 'var(--loss, #e5484d)'
  const columns = r?.detectedColumns ? Object.entries(r.detectedColumns) : []
  const errors = r?.errors ?? []
  const warnings = r?.warnings ?? []

  return (
    <Modal open={!!r} onClose={onClose} title="Import summary" width={560}>
      {r && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Icon size={28} style={{ color }} />
            <div>
              <p className="text-[15px] font-semibold" style={{ color: 'var(--text)' }}>
                {r.imported} {r.imported === 1 ? 'trade' : 'trades'} imported
                {r.failed > 0 && <span style={{ color: 'var(--text2)' }}> · {r.failed} skipped</span>}
              </p>
              <p className="text-[12.5px]" style={{ color: 'var(--text3)' }}>{r.totalRows} rows read from your file</p>
            </div>
          </div>

          {columns.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--text3)' }}>Columns we recognised</p>
              <div className="flex flex-wrap gap-1.5">
                {columns.map(([col, field]) => (
                  <span key={col} className="card2 px-2 py-1 text-[12px]" style={{ color: 'var(--text2)' }}>
                    {col} <span style={{ color: 'var(--text3)' }}>→</span> <span style={{ color: 'var(--text)' }}>{FIELD_LABELS[field] ?? field}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {warnings.length > 0 && (
            <ul className="space-y-1 text-[13px]" style={{ color: 'var(--text2)' }}>
              {warnings.map((w, i) => <li key={i} className="flex gap-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--text3)' }} />{w}</li>)}
            </ul>
          )}

          {errors.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--text3)' }}>Rows that were skipped</p>
              <div className="card2 max-h-52 overflow-auto divide-y" style={{ borderColor: 'var(--border)' }}>
                {errors.map((e, i) => (
                  <div key={i} className="flex gap-3 px-3 py-2 text-[13px]">
                    <span className="mono shrink-0 w-14" style={{ color: 'var(--text3)' }}>{e.row ? `Row ${e.row}` : 'File'}</span>
                    <span style={{ color: 'var(--text)' }}>{e.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button onClick={onClose} className="btn-primary !py-2 !px-4 text-[13.5px]">Done</button>
          </div>
        </div>
      )}
    </Modal>
  )
}
