'use client'

import * as React from 'react'
import Link from 'next/link'
import { ArrowRight, ChartLine } from 'lucide-react'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Segmented } from '@/components/shared/data-display'
import { TrendBadge } from '@/components/shared/status-badge'
import { PriceHistoryChart, type ChartRow } from '@/components/charts/price-history-chart'
import { getCommodity, getSeries } from '@/lib/data'
import { formatPct, formatTZS } from '@/lib/format'

const COMMODITY_TABS = [
  { value: 'maize', label: 'Maize' },
  { value: 'beans', label: 'Beans' },
  { value: 'tomatoes', label: 'Tomatoes' },
  { value: 'onions', label: 'Onions' },
]

const RANGE_TABS = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
]

export function PriceTrendCard({ defaultCommodity = 'maize' }: { defaultCommodity?: string }) {
  const [commodityId, setCommodityId] = React.useState(defaultCommodity)
  const [range, setRange] = React.useState('30')

  const commodity = getCommodity(commodityId)
  const points = React.useMemo(
    () => getSeries(commodityId, null, 'wholesale', Number(range), 'daily'),
    [commodityId, range]
  )

  const rows: ChartRow[] = points.map((point) => ({
    label: point.label,
    date: point.date,
    values: { price: point.value },
  }))

  const latest = points[points.length - 1]?.value ?? 0
  const first = points[0]?.value ?? 0
  const changePct = first ? ((latest - first) / first) * 100 : 0
  const low = points.length ? Math.min(...points.map((p) => p.value)) : 0
  const high = points.length ? Math.max(...points.map((p) => p.value)) : 0

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader
        icon={ChartLine}
        title="Price trend"
        description={`Average wholesale price across recorded markets · ${commodity?.name ?? ''} (${commodity?.unit ?? ''})`}
        action={
          <Segmented
            options={RANGE_TABS}
            value={range}
            onChange={setRange}
            ariaLabel="Select time range"
            size="sm"
          />
        }
      />
      <PanelBody className="flex-1">
        <Segmented
          options={COMMODITY_TABS}
          value={commodityId}
          onChange={setCommodityId}
          ariaLabel="Select commodity for price trend"
          className="mb-5"
        />

        <PriceHistoryChart
          rows={rows}
          series={[{ id: 'price', name: 'Market average', color: 'var(--chart-1)' }]}
          area
          height={264}
          ariaLabel={`Average wholesale price trend across recorded markets for ${commodity?.name}`}
        />

        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <div>
            <dt className="text-xs text-muted-foreground">Latest average</dt>
            <dd className="mt-1 font-display text-lg leading-none font-extrabold tracking-tight text-foreground tabular-nums">
              {formatTZS(latest)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Change ({range} days)</dt>
            <dd className="mt-1 flex items-center gap-1.5">
              <TrendBadge value={changePct} />
              <span className="text-[11.5px] text-muted-foreground">vs. period start</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Period range</dt>
            <dd className="mt-1 text-[13px] font-medium text-foreground tabular-nums">
              {formatTZS(low, { compact: true })} – {formatTZS(high, { compact: true })}
            </dd>
          </div>
        </dl>
      </PanelBody>
      <PanelFooter>
        <p className="text-xs text-muted-foreground">
          {commodity?.name} moved{' '}
          <span className="font-medium text-foreground">{formatPct(changePct)}</span> over the{' '}
          {range === '30' ? 'last 30 days' : 'last 90 days'}.
        </p>
        <Link
          href={`/farmer/price-history?commodity=${commodityId}`}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
          Full history
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </PanelFooter>
    </Panel>
  )
}
