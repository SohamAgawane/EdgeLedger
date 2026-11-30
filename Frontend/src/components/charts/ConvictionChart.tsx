import { useId } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from 'recharts'
import type { ConvictionItem } from '../../types'
import { fCurrency, fCompact } from '../../utils/formatters'
import { tooltipStyle, axisTick, axisTickText } from './chartTheme'

export default function ConvictionChart({
  data,
}: {
  data: ConvictionItem[]
}) {
  const id = useId()
  const brandGradient = `${id}-brand`
  const lossGradient = `${id}-loss`

  if (!data?.length)
    return (
      <p
        className="text-center text-[13px] py-8"
        style={{ color: 'var(--text3)' }}
      >
        Add a conviction score (1–10) when logging trades.
      </p>
    )

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 14 }}
      >
        <defs>
          {/* Brand gradient */}
          <linearGradient
            id={brandGradient}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="var(--profit)"
              stopOpacity={1}
            />
            <stop
              offset="100%"
              stopColor="var(--profit)"
              stopOpacity={0.25}
            />
          </linearGradient>

          {/* Loss gradient */}
          <linearGradient
            id={lossGradient}
            x1="0"
            y1="1"
            x2="0"
            y2="0"
          >
            <stop
              offset="0%"
              stopColor="var(--loss)"
              stopOpacity={1}
            />
            <stop
              offset="100%"
              stopColor="var(--loss)"
              stopOpacity={0.25}
            />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="2 4"
          stroke="var(--border)"
          vertical={false}
        />

        <XAxis
          dataKey="convictionScore"
          tick={axisTickText}
          axisLine={false}
          tickLine={false}
          label={{
            value: 'Conviction score',
            position: 'insideBottom',
            offset: -8,
            fontSize: 11,
            fill: 'var(--text3)',
          }}
        />

        <YAxis
          tick={axisTick}
          tickFormatter={(v) => fCompact(v)}
          axisLine={false}
          tickLine={false}
          width={52}
        />

        <ReferenceLine y={0} stroke="var(--border2)" />

        <Tooltip
          {...tooltipStyle}
          formatter={(v: number) => [fCurrency(v), 'Avg P&L']}
          labelFormatter={(l) => `Conviction ${l}/10`}
        />

        <Bar
          dataKey="avgPnl"
          radius={[4, 4, 0, 0]}
          maxBarSize={32}
        >
          {data.map((d, i) => (
            <Cell
              key={i}
              fill={
                d.avgPnl >= 0
                  ? `url(#${brandGradient})`
                  : `url(#${lossGradient})`
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}