import type { RiskItem } from '../../types'
import { AlertTriangle } from 'lucide-react'
import { fCurrency } from '../../utils/formatters'

export default function RiskChart({
  data,
}: {
  data: RiskItem[]
}) {
  if (!data?.length)
    return (
      <p
        className="text-center text-[13px] py-8"
        style={{ color: 'var(--text3)' }}
      >
        Open positions will show how your capital is spread
        across sectors.
      </p>
    )

  return (
    <div className="space-y-4">
      {data.map((d) => {
        const color = d.isOverConcentrated
          ? 'var(--warn)'
          : 'var(--brand)'

        return (
          <div key={d.sector} className="group">
            {/* Sector information */}
            <div className="flex items-center justify-between mb-2 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="text-[13.5px] font-medium truncate"
                  style={{ color: 'var(--text)' }}
                >
                  {d.sector}
                </span>

                {d.isOverConcentrated && (
                  <span
                    className="flex items-center gap-1 text-[10.5px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
                    style={{
                      background: 'var(--warn-bg)',
                      color: 'var(--warn)',
                      border:
                        '1px solid color-mix(in srgb, var(--warn) 15%, transparent)',
                    }}
                  >
                    <AlertTriangle size={10} />
                    Over 30%
                  </span>
                )}
              </div>

              {/* Capital and percentage */}
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="mono text-[12px]"
                  style={{ color: 'var(--text2)' }}
                >
                  {fCurrency(d.totalCapital)}
                </span>

                <span
                  className="mono text-[12.5px] font-medium"
                  style={{
                    color: d.isOverConcentrated
                      ? 'var(--warn)'
                      : 'var(--text)',
                  }}
                >
                  {d.percentage.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Progress track */}
            <div
              className="relative h-2.5 rounded-full"
              style={{
                background: 'var(--bg2)',
                boxShadow:
                  'inset 0 0 0 1px var(--border)',
              }}
            >
              {/* Risk zone beyond 30% */}
              <div
                className="absolute inset-y-0 right-0 rounded-r-full"
                style={{
                  left: '30%',
                  background:
                    'color-mix(in srgb, var(--warn) 5%, transparent)',
                }}
              />

              {/* Gradient progress bar */}
              <div
                className="relative h-full rounded-full transition-all duration-500 ease-out group-hover:brightness-110"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(d.percentage, 100)
                  )}%`,

                  background: `linear-gradient(
                    90deg,
                    color-mix(in srgb, ${color} 35%, transparent) 0%,
                    color-mix(in srgb, ${color} 75%, transparent) 60%,
                    ${color} 100%
                  )`,

                  boxShadow: `0 0 8px color-mix(
                    in srgb,
                    ${color} 15%,
                    transparent
                  )`,
                }}
              />

              {/* 30% concentration threshold */}
              <span
                className="absolute top-[-3px] h-[16px] w-0 z-10"
                style={{
                  left: '30%',
                  borderLeft:
                    '1px dashed var(--text3)',
                  opacity: 0.7,
                }}
                title="30% concentration limit"
              />
            </div>
          </div>
        )
      })}

      {/* Chart legend */}
      <div
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3"
        style={{
          borderTop: '1px solid var(--border)',
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--brand)' }}
          />
          <span
            className="text-[10px]"
            style={{ color: 'var(--text3)' }}
          >
            Normal allocation
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--warn)' }}
          />
          <span
            className="text-[10px]"
            style={{ color: 'var(--text3)' }}
          >
            Overconcentrated
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="h-3 w-0"
            style={{
              borderLeft: '1px dashed var(--text3)',
            }}
          />
          <span
            className="text-[10px]"
            style={{ color: 'var(--text3)' }}
          >
            30% limit
          </span>
        </div>
      </div>
    </div>
  )
}