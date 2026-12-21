'use client'

import { Area, AreaChart, ResponsiveContainer } from 'recharts'

export function Sparkline({
  data,
  color = 'var(--chart-1)',
  height = 40,
  className,
}: {
  data: { value: number }[]
  color?: string
  height?: number
  className?: string
}) {
  return (
    <div className={className} style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 96, height }}>
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.12}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
