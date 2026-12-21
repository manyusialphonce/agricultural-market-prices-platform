'use client'

import * as React from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatTZS } from '@/lib/format'

export type ChartSeries = { id: string; name: string; color: string }
export type ChartRow = { label: string; date?: string; values: Record<string, number> }

type TooltipItem = { value?: number | string; name?: string; color?: string }
type TooltipProps = { active?: boolean; payload?: TooltipItem[]; label?: string | number }

function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: TooltipProps & { valueFormatter: (value: number) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-40 rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      <div className="flex flex-col gap-1">
        {payload.map((item, index) => (
          <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ background: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </span>
            <span className="font-medium text-foreground tabular-nums">
              {valueFormatter(Number(item.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PriceHistoryChart({
  rows,
  series,
  height = 280,
  area = false,
  valueFormatter = formatTZS,
  yTickFormatter,
  ariaLabel,
}: {
  rows: ChartRow[]
  series: ChartSeries[]
  height?: number
  area?: boolean
  valueFormatter?: (value: number) => string
  yTickFormatter?: (value: number) => string
  ariaLabel?: string
}) {
  const flatRows = React.useMemo(
    () => rows.map((row) => ({ label: row.label, ...row.values })),
    [rows]
  )

  const tickFormatter =
    yTickFormatter ?? ((value: number) => formatTZS(value, { compact: true }).replace('TZS ', ''))

  if (!rows.length) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground"
        style={{ height }}
      >
        No price observations for this selection.
      </div>
    )
  }

  return (
    <div>
      <div style={{ height }} role="img" aria-label={ariaLabel ?? 'Price history chart'}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 520, height }}>

          <ComposedChart data={flatRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              minTickGap={22}
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={62}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              tickFormatter={tickFormatter}
              domain={['auto', 'auto']}
            />
            <Tooltip
              content={(props) => (
                <ChartTooltip {...(props as unknown as TooltipProps)} valueFormatter={valueFormatter} />
              )}
              cursor={{ stroke: 'var(--border)', strokeWidth: 1 }}
            />
            {series.map((item, index) =>
              area && index === 0 ? (
                <Area
                  key={item.id}
                  type="monotone"
                  dataKey={item.id}
                  name={item.name}
                  stroke={item.color}
                  strokeWidth={2.2}
                  fill={item.color}
                  fillOpacity={0.12}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={item.id}
                  type="monotone"
                  dataKey={item.id}
                  name={item.name}
                  stroke={item.color}
                  strokeWidth={2.2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              )
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {series.length > 1 && (
        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {series.map((item) => (
            <li key={item.id} className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-4 rounded-full"
                style={{ background: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
