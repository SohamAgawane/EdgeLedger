import { useId } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  ReferenceDot,
} from 'recharts'
import type { Trade } from '../../types'
import {
  fDateShort,
  fCurrency,
  fCompact,
} from '../../utils/formatters'
import { tooltipStyle, axisTick } from './chartTheme'

export default function PerformanceChart({
  trades,
}: {
  trades: Trade[]
}) {
  const id = useId()

  const fillGradient = `${id}-equity-fill`
  const strokeGradient = `${id}-equity-stroke`

  const data = [...trades]
    .filter((t) => !t.isOpen)
    .sort(
      (a, b) =>
        new Date(a.entryDate).getTime() -
        new Date(b.entryDate).getTime()
    )
    .reduce<{ date: string; cumPnl: number }[]>((acc, t) => {
      const prev = acc[acc.length - 1]?.cumPnl ?? 0

      acc.push({
        date: fDateShort(t.entryDate),
        cumPnl: +(prev + t.pnl).toFixed(2),
      })

      return acc
    }, [])

  if (!data.length)
    return (
      <div className="flex items-center justify-center h-full">
        <p
          className="text-[13px]"
          style={{ color: 'var(--text3)' }}
        >
          Your equity curve appears after your first closed trade.
        </p>
      </div>
    )

  const lastPoint = data[data.length - 1]

  const color =
    lastPoint.cumPnl >= 0
      ? 'var(--profit)'
      : 'var(--loss)'

  // Calculate where the zero baseline falls.
  const max = Math.max(0, ...data.map((d) => d.cumPnl))
  const min = Math.min(0, ...data.map((d) => d.cumPnl))

  const offset =
    max === min ? 1 : max / (max - min)

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
        margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
      >
        <defs>
          {/* Dynamic area gradient */}
          <linearGradient
            id={fillGradient}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="var(--profit)"
              stopOpacity={0.32}
            />

            <stop
              offset={offset}
              stopColor="var(--profit)"
              stopOpacity={0.02}
            />

            <stop
              offset={offset}
              stopColor="var(--loss)"
              stopOpacity={0.02}
            />

            <stop
              offset="100%"
              stopColor="var(--loss)"
              stopOpacity={0.32}
            />
          </linearGradient>

          {/* Dynamic line color */}
          <linearGradient
            id={strokeGradient}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset={offset}
              stopColor="var(--profit)"
            />

            <stop
              offset={offset}
              stopColor="var(--loss)"
            />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="2 4"
          stroke="var(--border)"
          vertical={false}
        />

        <XAxis
          dataKey="date"
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          minTickGap={32}
        />

        <YAxis
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          width={52}
          tickFormatter={(v) => fCompact(v)}
          domain={[
            (dataMin: number) => Math.min(0, dataMin),
            (dataMax: number) => Math.max(0, dataMax),
          ]}
        />

        {/* Zero baseline */}
        <ReferenceLine
          y={0}
          stroke="var(--border2)"
          strokeDasharray="4 4"
        />

        <Tooltip
          {...tooltipStyle}
          formatter={(v: number) => [
            fCurrency(v),
            'Cumulative P&L',
          ]}
          cursor={{
            stroke: 'var(--text3)',
            strokeDasharray: '4 4',
            strokeOpacity: 0.5,
          }}
        />

        {/* Equity curve */}
        <Area
          type="monotone"
          dataKey="cumPnl"
          stroke={
            max === min
              ? color
              : `url(#${strokeGradient})`
          }
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={`url(#${fillGradient})`}
          fillOpacity={1}
          baseValue={0}
          dot={false}
          animationDuration={1000}
          animationEasing="ease-out"
          activeDot={{
            r: 5,
            strokeWidth: 2,
            stroke: 'var(--card)',
            fill: 'var(--text)',
          }}
        />

        {/* Latest point — outer glow */}
        <ReferenceDot
          x={lastPoint.date}
          y={lastPoint.cumPnl}
          r={9}
          fill={color}
          fillOpacity={0.12}
          stroke="none"
          ifOverflow="visible"
        />

        {/* Latest point — solid indicator */}
        <ReferenceDot
          x={lastPoint.date}
          y={lastPoint.cumPnl}
          r={4}
          fill={color}
          stroke="var(--card)"
          strokeWidth={1.5}
          ifOverflow="visible"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}