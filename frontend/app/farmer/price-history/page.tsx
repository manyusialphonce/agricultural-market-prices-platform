'use client'

import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  CalendarRange,
  ChartLine,
  Check,
  GitCompareArrows,
  Info,
  MapPin,
  TrendingUp,
} from 'lucide-react'
import {
  EmptyState,
  PageHeader,
  Pagination,
  Segmented,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { TrendBadge } from '@/components/shared/status-badge'
import { PriceHistoryChart, type ChartRow } from '@/components/charts/price-history-chart'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Input } from '@/components/ui/input'
import {
  COMMODITIES,
  DATASET_FIRST_DATE,
  DATASET_LAST_DATE,
  DEMO_NOW,
  HISTORY_DAYS,
  MARKETS,
  dayToDate,
  getCommodity,
  getComparisonSeries,
  getMarket,
  getMarketQuotes,
  isoDateToDayIndex,
  type Granularity,
  type PriceType,
} from '@/lib/data'
import { formatDate, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)']

const PRICE_TYPE_OPTIONS = [
  { value: 'wholesale' as PriceType, label: 'Wholesale' },
  { value: 'retail' as PriceType, label: 'Retail' },
]

const GRANULARITY_OPTIONS: { value: Granularity; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const RANGE_OPTIONS: { value: '30' | '90' | '180' | 'custom'; label: string }[] = [
  { value: '30', label: '30d' },
  { value: '90', label: '90d' },
  { value: '180', label: '180d' },
  { value: 'custom', label: 'Custom' },
]

const TABLE_PAGE_SIZE = 8

function shortName(name: string) {
  return name.replace(' Central Market', '').replace(' Market', '')
}

function defaultMarketsFor(commodityId: string) {
  const supported = MARKETS.filter((market) => market.commodities.includes(commodityId))
  const preferred = ['kariakoo', 'mwanjelwa', 'kirumba']
  const picked = preferred.filter((id) => supported.some((market) => market.id === id))
  for (const market of supported) {
    if (picked.length >= 3) break
    if (!picked.includes(market.id)) picked.push(market.id)
  }
  return picked.slice(0, 3)
}

function PriceHistoryContent() {
  const searchParams = useSearchParams()
  const initialCommodity = React.useMemo(() => {
    const param = searchParams.get('commodity')
    return param && getCommodity(param) ? param : 'maize'
  }, [searchParams])

  const [commodityId, setCommodityId] = React.useState(initialCommodity)
  const [priceType, setPriceType] = React.useState<PriceType>('wholesale')
  const [granularity, setGranularity] = React.useState<Granularity>('daily')
  const [range, setRange] = React.useState<'30' | '90' | '180' | 'custom'>('90')
  const [customStart, setCustomStart] = React.useState('2026-11-01')
  const [customEnd, setCustomEnd] = React.useState(DATASET_LAST_DATE)
  const [selectedMarkets, setSelectedMarkets] = React.useState<string[]>(() =>
    defaultMarketsFor(initialCommodity)
  )
  const [page, setPage] = React.useState(1)

  const commodity = getCommodity(commodityId)!

  const supportedMarkets = React.useMemo(
    () =>
      MARKETS.filter((market) => market.commodities.includes(commodityId)).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [commodityId]
  )

  const startIdx =
    range === 'custom'
      ? isoDateToDayIndex(customStart)
      : Math.max(0, HISTORY_DAYS - 1 - Number(range) + 1)
  const endIdx = range === 'custom' ? isoDateToDayIndex(customEnd) : HISTORY_DAYS - 1
  const rangeValid = startIdx <= endIdx
  const days = rangeValid ? endIdx - startIdx + 1 : 0

  const comparison = React.useMemo(() => {
    if (!rangeValid || days <= 0 || selectedMarkets.length === 0) {
      return { rows: [] as { date: string; label: string; values: Record<string, number> }[], series: [] as { id: string; name: string }[] }
    }
    return getComparisonSeries(commodityId, selectedMarkets, priceType, days, granularity, endIdx)
  }, [commodityId, selectedMarkets, priceType, days, granularity, endIdx, rangeValid])

  const chartRows: ChartRow[] = comparison.rows.map((row) => ({
    label: row.label,
    date: row.date,
    values: row.values,
  }))
  const chartSeries = comparison.series.map((series, index) => ({
    id: series.id,
    name: series.name,
    color: CHART_COLORS[index] ?? 'var(--chart-1)',
  }))

  const marketSummaries = comparison.series.map((series, index) => {
    const points = comparison.rows
      .map((row) => row.values[series.id])
      .filter((value): value is number => typeof value === 'number')
    const first = points[0] ?? 0
    const last = points[points.length - 1] ?? 0
    const high = points.length ? Math.max(...points) : 0
    const low = points.length ? Math.min(...points) : 0
    const changePct = first ? ((last - first) / first) * 100 : 0
    return {
      id: series.id,
      name: series.name,
      color: CHART_COLORS[index] ?? 'var(--chart-1)',
      last,
      high,
      low,
      changePct,
      points: points.length,
    }
  })

  const tableRows = React.useMemo(() => {
    const rows = comparison.rows
    return rows
      .map((row, index) => {
        const previous = index > 0 ? rows[index - 1] : null
        const entries = comparison.series
          .map((series) => {
            const value = row.values[series.id]
            const previousValue = previous?.values[series.id]
            if (typeof value !== 'number') return null
            const changePct =
              typeof previousValue === 'number' && previousValue
                ? ((value - previousValue) / previousValue) * 100
                : 0
            return { id: series.id, name: series.name, value, changePct }
          })
          .filter((entry): entry is { id: string; name: string; value: number; changePct: number } => Boolean(entry))
        const leader = entries.reduce<(typeof entries)[number] | null>(
          (best, entry) => (!best || entry.value > best.value ? entry : best),
          null
        )
        return { date: row.date, label: row.label, entries, leaderId: leader?.id ?? null }
      })
      .reverse()
  }, [comparison])

  const pageCount = Math.max(1, Math.ceil(tableRows.length / TABLE_PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pagedTableRows = tableRows.slice(
    (safePage - 1) * TABLE_PAGE_SIZE,
    safePage * TABLE_PAGE_SIZE
  )

  React.useEffect(() => {
    setPage(1)
  }, [commodityId, priceType, granularity, range, customStart, customEnd, selectedMarkets])

  function toggleMarket(marketId: string) {
    setSelectedMarkets((prev) => {
      if (prev.includes(marketId)) return prev.filter((id) => id !== marketId)
      if (prev.length >= 3) {
        toast('You can compare up to 3 markets at a time')
        return prev
      }
      return [...prev, marketId]
    })
  }

  const latestQuoteFor = (marketId: string) =>
    getMarketQuotes(commodityId, priceType, 'latest').find((quote) => quote.market.id === marketId)

  const rangeLabel = `${formatDate(dayToDate(startIdx))} – ${formatDate(dayToDate(endIdx))}`
  const pointCount = comparison.rows.length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Price history"
        title="Price History"
        description="Track how prices for a commodity have moved over time and compare markets across daily, weekly or monthly views."
        actions={
          <a
            href="#history-table"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ChartLine className="size-4" aria-hidden="true" />
            Jump to historical table
          </a>
        }
      />

      <Panel>
        <PanelHeader
          icon={CalendarRange}
          title="Analysis settings"
          description="Choose the crop, price type, time range and up to three markets to compare."
        />
        <PanelBody className="flex flex-col gap-5 pt-3">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="history-commodity" className="text-[12.5px] font-medium text-muted-foreground">
                Commodity
              </Label>
              <NativeSelect
                id="history-commodity"
                value={commodityId}
                onChange={(event) => {
                  const nextId = event.target.value
                  setCommodityId(nextId)
                  setSelectedMarkets(defaultMarketsFor(nextId))
                }}
              >
                {COMMODITIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.localName}) — per {item.unit}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-muted-foreground">Price type</span>
              <Segmented
                options={PRICE_TYPE_OPTIONS}
                value={priceType}
                onChange={setPriceType}
                ariaLabel="Select price type"
                className="w-fit"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-muted-foreground">View</span>
              <Segmented
                options={GRANULARITY_OPTIONS}
                value={granularity}
                onChange={setGranularity}
                ariaLabel="Select time granularity"
                className="w-fit"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-muted-foreground">Date range</span>
              <Segmented
                options={RANGE_OPTIONS}
                value={range}
                onChange={setRange}
                ariaLabel="Select date range"
                className="w-fit"
              />
            </div>
          </div>

          {range === 'custom' && (
            <div className="rounded-xl border border-border bg-muted/40 p-3.5">
              <div className="grid gap-3 sm:max-w-md sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="history-start" className="text-[12px] font-medium text-muted-foreground">
                    From
                  </Label>
                  <Input
                    id="history-start"
                    type="date"
                    min={DATASET_FIRST_DATE}
                    max={DATASET_LAST_DATE}
                    value={customStart}
                    onChange={(event) => setCustomStart(event.target.value)}
                    className="h-9 text-sm"
                    aria-invalid={!rangeValid || undefined}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="history-end" className="text-[12px] font-medium text-muted-foreground">
                    To
                  </Label>
                  <Input
                    id="history-end"
                    type="date"
                    min={DATASET_FIRST_DATE}
                    max={DATASET_LAST_DATE}
                    value={customEnd}
                    onChange={(event) => setCustomEnd(event.target.value)}
                    className="h-9 text-sm"
                    aria-invalid={!rangeValid || undefined}
                  />
                </div>
              </div>
              {rangeValid ? (
                <p className="mt-2 text-[11.5px] text-muted-foreground">
                  Price history is available from {formatDate(dayToDate(0))} to{' '}
                  {formatDate(dayToDate(HISTORY_DAYS - 1))}.
                </p>
              ) : (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  The start date must be on or before the end date.
                </p>
              )}
            </div>
          )}

          <fieldset>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-[12.5px] font-medium text-muted-foreground">
                Markets to compare ({selectedMarkets.length} of max. 3 selected)
              </legend>
              <button
                type="button"
                onClick={() => setSelectedMarkets(defaultMarketsFor(commodityId))}
                className="rounded-md px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-brand-soft"
              >
                Reset to suggested markets
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {supportedMarkets.map((market) => {
                const selected = selectedMarkets.includes(market.id)
                return (
                  <button
                    key={market.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMarket(market.id)}
                    className={cn(
                      'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground'
                    )}
                  >
                    {selected && <Check className="size-3.5" aria-hidden="true" />}
                    {shortName(market.name)}
                  </button>
                )
              })}
            </div>
          </fieldset>
        </PanelBody>
        <PanelFooter>
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {granularity === 'daily'
                ? 'Each point is the price recorded for that day.'
                : granularity === 'weekly'
                  ? 'Each point averages the daily observations in a 7-day period ending on the labelled date.'
                  : 'Each point averages all daily observations in that calendar month.'}
            </span>
          </p>
          <p className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {rangeValid ? `${rangeLabel} · ${pointCount} points` : 'Invalid date range'}
          </p>
        </PanelFooter>
      </Panel>

      {selectedMarkets.length === 0 ? (
        <Panel>
          <EmptyState
            icon={GitCompareArrows}
            title="Select at least one market"
            description="Pick one to three markets above to draw the price history chart and table."
          />
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <Panel className="flex h-full flex-col">
                <PanelHeader
                  icon={TrendingUp}
                  title={`${commodity.name} price history`}
                  description={`${priceType === 'wholesale' ? 'Wholesale' : 'Retail'} price per ${commodity.unit} · ${granularity} view · ${granularity === 'daily' ? '' : 'period averages · '}${rangeLabel}`}
                />
                <PanelBody className="flex-1">
                  <PriceHistoryChart
                    rows={chartRows}
                    series={chartSeries}
                    height={320}
                    ariaLabel={`${commodity.name} price history for selected markets`}
                  />
                </PanelBody>
                <PanelFooter>
                  <span className="text-xs text-muted-foreground">
                    Prices as of {formatDate(DEMO_NOW, 'long')} · values in TZS
                  </span>
                </PanelFooter>
              </Panel>
            </div>

            <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
              {marketSummaries.map((summary) => {
                const market = getMarket(summary.id)
                const quote = latestQuoteFor(summary.id)
                return (
                  <Panel key={summary.id} className="flex-1 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-[13.5px] font-semibold text-foreground">
                          <span
                            className="h-1 w-4 shrink-0 rounded-full"
                            style={{ background: summary.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{market?.name}</span>
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3" aria-hidden="true" />
                          {quote?.regionName} · {market?.district}
                        </p>
                      </div>
                      <TrendBadge value={summary.changePct} label="Period change" />
                    </div>
                    <p className="mt-3 font-display text-[22px] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                      {formatTZS(summary.last)}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                      Period end value · per {commodity.unit}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                      <div>
                        <p className="text-muted-foreground">Period high</p>
                        <p className="mt-0.5 font-medium text-foreground tabular-nums">
                          {formatTZS(summary.high, { compact: true })}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Period low</p>
                        <p className="mt-0.5 font-medium text-foreground tabular-nums">
                          {formatTZS(summary.low, { compact: true })}
                        </p>
                      </div>
                    </div>
                    {quote && (
                      <p className="mt-3 text-[11.5px] text-muted-foreground">
                        Latest recorded price {formatTZS(quote.price)} ·{' '}
                        {quote.status === 'verified'
                          ? 'reviewed'
                          : quote.status === 'pending'
                            ? 'pending review'
                            : 'rejected'}
                      </p>
                    )}
                  </Panel>
                )
              })}
              {marketSummaries.length === 0 && (
                <Panel>
                  <EmptyState
                    icon={ChartLine}
                    title="No data in this range"
                    description="Adjust the date range or granularity to see price movements."
                  />
                </Panel>
              )}
            </div>
          </div>

          <Panel id="history-table" className="scroll-mt-24">
            <PanelHeader
              icon={ChartLine}
              title="Historical price table"
              description={`${commodity.name} · ${granularity === 'daily' ? 'daily prices' : granularity === 'weekly' ? 'weekly averages' : 'monthly averages'} · new periods first. Change is measured against the previous period.`}
            />
            {tableRows.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="No historical observations"
                description="There are no observations for this selection. Try a wider date range."
              />
            ) : (
              <>
                <div className="mt-3 overflow-x-auto border-t border-border">
                  <table
                    className="w-full text-left text-sm"
                    style={{ minWidth: 360 + comparison.series.length * 150 }}
                  >
                    <thead>
                      <tr className="border-b border-border">
                        <th scope="col" className="py-2.5 pr-3 pl-5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Period
                        </th>
                        {chartSeries.map((series) => (
                          <th
                            key={series.id}
                            scope="col"
                            className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-1 w-3 rounded-full"
                                style={{ background: series.color }}
                                aria-hidden="true"
                              />
                              {shortName(series.name)}
                            </span>
                          </th>
                        ))}
                        <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Highest
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {pagedTableRows.map((row) => (
                        <tr key={row.date} className="transition-colors hover:bg-muted/40">
                          <td className="py-3 pr-3 pl-5">
                            <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                              {formatDate(row.date)}
                            </p>
                            {granularity !== 'daily' && (
                              <p className="text-[11.5px] text-muted-foreground">
                                Period ending {row.label}
                              </p>
                            )}
                          </td>
                          {comparison.series.map((series) => {
                            const entry = row.entries.find((item) => item.id === series.id)
                            return (
                              <td key={series.id} className="px-3 py-3 text-right">
                                {entry ? (
                                  <>
                                    <p className="text-[13px] font-semibold text-foreground tabular-nums">
                                      {formatTZS(entry.value)}
                                    </p>
                                    <div className="mt-1 flex justify-end">
                                      {entry.changePct === 0 ? (
                                        <span className="text-[11px] text-muted-foreground">—</span>
                                      ) : (
                                        <TrendBadge value={entry.changePct} />
                                      )}
                                    </div>
                                  </>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </td>
                            )
                          })}
                          <td className="py-3 pr-5 pl-3 text-right">
                            {row.leaderId ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11.5px] font-medium text-primary">
                                {shortName(
                                  comparison.series.find((series) => series.id === row.leaderId)?.name ?? ''
                                )}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-border px-5 py-3.5">
                  <Pagination
                    page={safePage}
                    pageCount={pageCount}
                    onPageChange={setPage}
                    totalItems={tableRows.length}
                    pageSize={TABLE_PAGE_SIZE}
                  />
                </div>
              </>
            )}
          </Panel>
        </>
      )}
    </div>
  )
}

export default function PriceHistoryPage() {
  return (
    <React.Suspense fallback={null}>
      <PriceHistoryContent />
    </React.Suspense>
  )
}
