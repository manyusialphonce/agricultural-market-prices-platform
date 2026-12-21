'use client'

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatTZS } from '@/lib/format'

export type BarDatum = {
  label: string
  value: number
  highlighted?: boolean
  sublabel?: string
}

type TooltipProps = {
  active?: boolean
  payload?: { payload?: BarDatum }[]
}

function BarTooltip({ active, payload }: TooltipProps) {
  const datum = payload?.[0]?.payload
  if (!active || !datum) return null
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <p className="font-semibold text-foreground">{datum.label}</p>
      {datum.sublabel && <p className="mt-0.5 text-muted-foreground">{datum.sublabel}</p>}
      <p className="mt-1 font-medium text-foreground tabular-nums">{formatTZS(datum.value)}</p>
    </div>
  )
}

export function ComparisonBarChart({
  data,
  height,
  color = 'var(--chart-1)',
  highlightColor = 'var(--brand-accent)',
  valueFormatter = (value: number) => formatTZS(value, { compact: true }),
  yWidth = 112,
  showLabels = true,
}: {
  data: BarDatum[]
  height?: number
  color?: string
  highlightColor?: string
  valueFormatter?: (value: number) => string
  yWidth?: number
  showLabels?: boolean
}) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        No data for this selection.
      </div>
    )
  }

  const chartHeight = height ?? Math.max(180, data.length * 42 + 16)

  return (
    <div style={{ height: chartHeight }} role="img" aria-label="Market comparison bar chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 360, height: chartHeight }}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: showLabels ? 76 : 12, bottom: 0, left: 0 }}
          barCategoryGap={12}
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="label"
            width={yWidth}
            tick={{ fontSize: 11.5, fill: 'var(--muted-foreground)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={(props) => <BarTooltip {...(props as unknown as TooltipProps)} />}
            cursor={{ fill: 'var(--muted)', fillOpacity: 0.6 }}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell
                key={entry.label}
                fill={entry.highlighted ? highlightColor : color}
                fillOpacity={entry.highlighted ? 1 : 0.78}
              />
            ))}
            {showLabels && (
              <LabelList
                dataKey="value"
                position="right"
                formatter={(value: unknown) => valueFormatter(Number(value))}
                style={{
                  fontSize: 11.5,
                  fill: 'var(--muted-foreground)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
