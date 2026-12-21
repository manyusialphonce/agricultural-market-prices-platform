'use client'

import * as React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  BadgeCheck,
  GitCompareArrows,
  Info,
  MapPin,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react'
import { useAppState } from '@/components/app-state'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Segmented,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge, TrendBadge, VerificationBadge } from '@/components/shared/status-badge'
import { ComparisonBarChart } from '@/components/charts/comparison-bar-chart'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import {
  CURRENT_FARMER,
  COMMODITIES,
  DEMO_NOW,
  REGIONS,
  getCommodity,
  getMarketQuotes,
  getRegion,
  type Period,
  type PriceType,
} from '@/lib/data'
import {
  DEFAULT_TRANSPORT_RATE,
  bestPriceOpportunity,
  compareMarketReturns,
} from '@/lib/calc'
import {
  formatDate,
  formatNumber,
  formatPct,
  formatTimeAgo,
  formatTZS,
} from '@/lib/format'
import { cn } from '@/lib/utils'

const PRICE_TYPE_OPTIONS = [
  { value: 'wholesale' as PriceType, label: 'Wholesale' },
  { value: 'retail' as PriceType, label: 'Retail' },
]

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'latest', label: 'Latest' },
  { value: '7d', label: '7-day avg' },
  { value: '30d', label: '30-day avg' },
]

function shortName(name: string) {
  return name.replace(' Central Market', '').replace(' Market', '')
}

function defaultMarkets(commodityId: string) {
  const quotes = getMarketQuotes(commodityId, 'wholesale', 'latest')
  const supported = new Set(quotes.map((quote) => quote.market.id))
  const preferred = ['kariakoo', 'mwanjelwa', 'kirumba', 'mafinga', 'morogoro-central']
  const picked = preferred.filter((id) => supported.has(id))
  for (const quote of quotes) {
    if (picked.length >= 5) break
    if (!picked.includes(quote.market.id)) picked.push(quote.market.id)
  }
  return picked.slice(0, 5)
}

function CompareContent() {
  const searchParams = useSearchParams()
  const { addComparison } = useAppState()

  const initialCommodity = React.useMemo(() => {
    const param = searchParams.get('commodity')
    return param && getCommodity(param) ? param : 'maize'
  }, [searchParams])

  const [commodityId, setCommodityId] = React.useState(initialCommodity)
  const [quantity, setQuantity] = React.useState('30')
  const [priceType, setPriceType] = React.useState<PriceType>('wholesale')
  const [period, setPeriod] = React.useState<Period>('latest')
  const [farmRegionId, setFarmRegionId] = React.useState(CURRENT_FARMER.regionId)
  const [transportRate, setTransportRate] = React.useState(String(DEFAULT_TRANSPORT_RATE))
  const [selectedMarkets, setSelectedMarkets] = React.useState<string[]>(() => {
    const param = searchParams.get('markets')
    const allQuotes = getMarketQuotes(initialCommodity, 'wholesale', 'latest')
    const supported = new Set(allQuotes.map((quote) => quote.market.id))
    const fromUrl = (param ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => supported.has(id))
    return fromUrl.length ? Array.from(new Set(fromUrl)) : defaultMarkets(initialCommodity)
  })

  const commodity = getCommodity(commodityId)!
  const farmRegion = getRegion(farmRegionId)!

  const quantityNumber = Number(quantity)
  const quantityValid = Number.isFinite(quantityNumber) && quantityNumber > 0
  const quantityValue = quantityValid ? Math.floor(quantityNumber) : 0
  const rateNumber = Number(transportRate)
  const rateValue = Number.isFinite(rateNumber) && rateNumber >= 0 ? rateNumber : DEFAULT_TRANSPORT_RATE

  const allQuotes = React.useMemo(
    () => getMarketQuotes(commodityId, priceType, period),
    [commodityId, priceType, period]
  )

  const opportunities = React.useMemo(
    () =>
      compareMarketReturns({
        commodityId,
        priceType,
        period,
        marketIds: selectedMarkets,
        quantity: quantityValue,
        farmRegionId,
        transportRate: rateValue,
      }),
    [commodityId, priceType, period, selectedMarkets, quantityValue, farmRegionId, rateValue]
  )

  const bestNet = opportunities[0]
  const bestPrice = bestPriceOpportunity(opportunities)
  const selectedQuotes = allQuotes.filter((quote) => selectedMarkets.includes(quote.market.id))
  const highestQuote = selectedQuotes[0]
  const lowestQuote = selectedQuotes[selectedQuotes.length - 1]
  const spread = highestQuote && lowestQuote ? highestQuote.price - lowestQuote.price : 0
  const spreadPct = lowestQuote?.price ? (spread / lowestQuote.price) * 100 : 0

  function toggleMarket(marketId: string, checked: boolean) {
    setSelectedMarkets((prev) => {
      if (checked) return prev.includes(marketId) ? prev : [...prev, marketId]
      return prev.filter((id) => id !== marketId)
    })
  }

  function selectAll() {
    setSelectedMarkets(allQuotes.map((quote) => quote.market.id))
  }

  function clearMarkets() {
    setSelectedMarkets([])
  }

  function resetForm() {
    setQuantity('30')
    setPriceType('wholesale')
    setPeriod('latest')
    setFarmRegionId(CURRENT_FARMER.regionId)
    setTransportRate(String(DEFAULT_TRANSPORT_RATE))
    setSelectedMarkets(defaultMarkets(commodityId))
  }

  function saveComparison() {
    if (!bestNet || !bestPrice || selectedMarkets.length === 0 || !quantityValid) return
    addComparison({
      label: `${commodity.name} · ${quantityValue} ${commodity.unit}${quantityValue === 1 ? '' : 's'} from ${farmRegion.name}`,
      commodityId,
      priceType,
      marketIds: selectedMarkets,
      quantity: quantityValue,
      bestNetMarketId: bestNet.quote.market.id,
      bestNet: bestNet.net,
      bestPriceMarketId: bestPrice.quote.market.id,
      bestPrice: bestPrice.quote.price,
    })
    toast.success('Comparison saved to My Favorites')
  }

  const chartData = opportunities.map((opportunity) => ({
    label: shortName(opportunity.quote.market.name),
    value: opportunity.net,
    highlighted: opportunity.rank === 1,
    sublabel: `${opportunity.quote.regionName} · net ${formatTZS(opportunity.net)}`,
  }))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Compare markets"
        title="Compare Markets"
        description="Put markets side by side for the same crop and quantity. See which market quotes the highest price — and which one actually leaves you with more after selling costs."
        actions={
          <Link
            href="/farmer/calculator"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Wallet className="size-4" aria-hidden="true" />
            Open selling calculator
          </Link>
        }
      />

      <DemoNotice />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Comparison builder */}
        <div className="min-w-0 xl:col-span-4">
          <Panel className="xl:sticky xl:top-24">
            <PanelHeader
              icon={GitCompareArrows}
              title="Build your comparison"
              description="Choose a crop, the quantity you have and the markets you want to compare."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="compare-commodity" className="text-[12.5px] font-medium text-muted-foreground">
                  Commodity
                </Label>
                <NativeSelect
                  id="compare-commodity"
                  value={commodityId}
                  onChange={(event) => {
                    const nextId = event.target.value
                    setCommodityId(nextId)
                    setSelectedMarkets(defaultMarkets(nextId))
                  }}
                >
                  {COMMODITIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.localName}) — {item.unit}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="compare-quantity" className="text-[12.5px] font-medium text-muted-foreground">
                  Quantity you want to sell
                </Label>
                <div className="relative">
                  <Input
                    id="compare-quantity"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    aria-invalid={!quantityValid || undefined}
                    aria-describedby={!quantityValid ? 'compare-quantity-error' : undefined}
                    className="h-9 pr-28 text-sm tabular-nums"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                    × {commodity.unit}
                  </span>
                </div>
                {!quantityValid && (
                  <p id="compare-quantity-error" role="alert" className="text-xs text-destructive">
                    Enter a quantity greater than zero.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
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
                  <span className="text-[12.5px] font-medium text-muted-foreground">
                    Comparison period
                  </span>
                  <Segmented
                    options={PERIOD_OPTIONS}
                    value={period}
                    onChange={setPeriod}
                    ariaLabel="Select comparison period"
                    className="w-fit"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Truck className="size-3.5 text-primary" aria-hidden="true" />
                  Cost assumptions
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="compare-region" className="text-[12px] font-medium text-muted-foreground">
                      Your farm location (region)
                    </Label>
                    <NativeSelect
                      id="compare-region"
                      value={farmRegionId}
                      onChange={(event) => setFarmRegionId(event.target.value)}
                      size="sm"
                    >
                      {REGIONS.map((region) => (
                        <option key={region.id} value={region.id}>
                          {region.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="compare-rate" className="text-[12px] font-medium text-muted-foreground">
                      Transport rate (TZS per km per 100 kg)
                    </Label>
                    <Input
                      id="compare-rate"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={1}
                      value={transportRate}
                      onChange={(event) => setTransportRate(event.target.value)}
                      className="h-8 text-sm tabular-nums"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  Transport is estimated from road distance between {farmRegion.name} and each
                  market. Loading, unloading and market handling fees are added per unit.
                </p>
              </div>

              <fieldset>
                <div className="flex items-center justify-between gap-2">
                  <legend className="text-[12.5px] font-medium text-muted-foreground">
                    Markets ({selectedMarkets.length} of {allQuotes.length} selected)
                  </legend>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={selectAll}
                      className="rounded-md px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-brand-soft"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={clearMarkets}
                      className="rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <ul className="mt-2 flex max-h-[340px] flex-col gap-1.5 overflow-y-auto pr-1">
                  {allQuotes.map((quote) => {
                    const checked = selectedMarkets.includes(quote.market.id)
                    return (
                      <li key={quote.market.id}>
                        <label
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
                            checked
                              ? 'border-primary/35 bg-brand-soft'
                              : 'border-border bg-card hover:bg-muted/50'
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) => toggleMarket(quote.market.id, Boolean(value))}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-foreground">
                              {quote.market.name}
                            </span>
                            <span className="block truncate text-[11.5px] text-muted-foreground">
                              {quote.regionName} · {quote.market.district}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[12.5px] font-semibold text-foreground tabular-nums">
                              {formatTZS(quote.price)}
                            </span>
                            <span className="block text-[10.5px] text-muted-foreground">
                              per {commodity.unit}
                            </span>
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
                {selectedMarkets.length === 0 && (
                  <p role="alert" className="mt-2 text-xs text-destructive">
                    Select at least one market to compare.
                  </p>
                )}
              </fieldset>
            </PanelBody>
            <PanelFooter className="flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={saveComparison}
                disabled={!bestNet || selectedMarkets.length === 0 || !quantityValid}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              >
                <Save className="size-4" aria-hidden="true" />
                Save comparison
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </button>
            </PanelFooter>
          </Panel>
        </div>

        {/* Results */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
          {opportunities.length === 0 ? (
            <Panel>
              <EmptyState
                icon={GitCompareArrows}
                title="Choose markets to compare"
                description="Select at least one market on the left to see prices, costs and estimated net returns for your consignment."
              />
            </Panel>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard
                  label="Highest market price"
                  value={formatTZS(bestPrice?.quote.price ?? 0)}
                  hint={`${bestPrice?.quote.market.name} · per ${commodity.unit}`}
                  icon={TrendingUp}
                  tone="info"
                  trend={bestPrice?.quote.changePct}
                  trendLabel="7-day change"
                />
                <StatCard
                  label="Best estimated net return"
                  value={formatTZS(bestNet?.net ?? 0)}
                  hint={`${bestNet?.quote.market.name} · ${formatTZS(bestNet?.netPerUnit ?? 0)} per unit after costs`}
                  icon={Wallet}
                  tone="brand"
                />
                <StatCard
                  label="Price spread (highest − lowest)"
                  value={formatTZS(spread)}
                  hint={`${lowestQuote?.market.name} to ${highestQuote?.market.name} · ${formatPct(spreadPct, 1, false)} higher`}
                  icon={Scale}
                  tone="neutral"
                />
                <StatCard
                  label="Markets compared"
                  value={formatNumber(opportunities.length)}
                  hint={`of ${allQuotes.length} markets trading ${commodity.name} · ${quantityValid ? `${formatNumber(quantityValue)} × ${commodity.unit}` : 'enter a quantity'}`}
                  icon={Store}
                  tone="warning"
                />
              </div>

              {bestPrice && bestNet && (
                <div
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border px-4 py-3.5',
                    bestPrice.quote.market.id === bestNet.quote.market.id
                      ? 'border-positive/25 bg-positive-soft'
                      : 'border-info/25 bg-info-soft'
                  )}
                >
                  {bestPrice.quote.market.id === bestNet.quote.market.id ? (
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
                  ) : (
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
                  )}
                  <div className="text-[13px] leading-relaxed">
                    {bestPrice.quote.market.id === bestNet.quote.market.id ? (
                      <>
                        <p className="font-semibold text-foreground">
                          Same market leads on price and net return
                        </p>
                        <p className="mt-0.5 text-muted-foreground">
                          {bestNet.quote.market.name} quotes the highest price and also keeps the
                          most after estimated transport and handling costs — about{' '}
                          <span className="font-medium text-foreground tabular-nums">
                            {formatTZS(bestNet.net)}
                          </span>{' '}
                          for your consignment.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-foreground">
                          Highest price is not the same as highest net return
                        </p>
                        <p className="mt-0.5 text-muted-foreground">
                          {bestPrice.quote.market.name} quotes the highest price at{' '}
                          <span className="font-medium text-foreground tabular-nums">
                            {formatTZS(bestPrice.quote.price)}
                          </span>
                          , but after estimated transport and handling,{' '}
                          <span className="font-medium text-foreground">
                            {bestNet.quote.market.name}
                          </span>{' '}
                          leaves you with{' '}
                          <span className="font-medium text-foreground tabular-nums">
                            {formatTZS(bestNet.net - bestPrice.net)}
                          </span>{' '}
                          more ({formatTZS(bestNet.net)} estimated net).
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              <Panel>
                <PanelHeader
                  icon={Scale}
                  title="Estimated net return by market"
                  description={`After transport from ${farmRegion.name}, loading & unloading and handling · ${quantityValid ? `${formatNumber(quantityValue)} × ${commodity.unit}` : 'quantity not set'}`}
                />
                <PanelBody>
                  <ComparisonBarChart data={chartData} yWidth={112} />
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader
                  icon={Store}
                  title="Market-by-market breakdown"
                  description="Sorted by estimated net return. All amounts in TZS."
                />
                <div className="mt-3 overflow-x-auto border-t border-border">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        {[
                          'Market',
                          `Price / ${commodity.unit}`,
                          'Gross revenue',
                          'Est. selling costs',
                          'Net return',
                        ].map((heading, index) => (
                          <th
                            key={heading}
                            scope="col"
                            className={cn(
                              'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                              index === 0 ? 'pr-3 pl-5' : index === 4 ? 'pr-5 pl-3' : 'px-3',
                              index >= 1 && 'text-right'
                            )}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {opportunities.map((opportunity) => {
                        const isBestNet = opportunity.rank === 1
                        const isBestPrice = bestPrice?.quote.market.id === opportunity.quote.market.id
                        return (
                          <tr
                            key={opportunity.quote.market.id}
                            className={cn(
                              'transition-colors hover:bg-muted/40',
                              isBestNet && 'bg-brand-soft/50'
                            )}
                          >
                            <td className="py-3 pr-3 pl-5">
                              <div className="flex items-start gap-2.5">
                                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-muted font-display text-[11px] font-bold text-muted-foreground tabular-nums">
                                  {opportunity.rank}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[13px] font-semibold text-foreground">
                                    {opportunity.quote.market.name}
                                  </p>
                                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                    <MapPin className="size-3" aria-hidden="true" />
                                    {opportunity.quote.regionName} · {opportunity.distanceKm} km
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                    {isBestNet && (
                                      <Badge tone="success" icon={Wallet}>
                                        Best net return
                                      </Badge>
                                    )}
                                    {isBestPrice && (
                                      <Badge tone="info" icon={TrendingUp}>
                                        Highest price
                                      </Badge>
                                    )}
                                    <VerificationBadge status={opportunity.quote.status} />
                                  </div>
                                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                                    Observed {formatDate(opportunity.quote.observedAt)} ·{' '}
                                    {formatTimeAgo(opportunity.quote.observedAt)}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right">
                              <p className="text-[13px] font-semibold whitespace-nowrap text-foreground tabular-nums">
                                {formatTZS(opportunity.quote.price)}
                              </p>
                              <div className="mt-1 flex justify-end">
                                <TrendBadge value={opportunity.quote.changePct} />
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right text-[13px] whitespace-nowrap text-foreground tabular-nums">
                              {formatTZS(opportunity.gross)}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <p className="text-[13px] whitespace-nowrap text-foreground tabular-nums">
                                {formatTZS(opportunity.totalCosts)}
                              </p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                transport {formatTZS(opportunity.transportCost, { compact: true })} +
                                handling {formatTZS(opportunity.handlingCost, { compact: true })}
                              </p>
                            </td>
                            <td className="py-3 pr-5 pl-3 text-right">
                              <p
                                className={cn(
                                  'font-display text-[14px] font-extrabold whitespace-nowrap tabular-nums',
                                  opportunity.net >= 0 ? 'text-foreground' : 'text-destructive'
                                )}
                              >
                                {formatTZS(opportunity.net)}
                              </p>
                              <p className="mt-0.5 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">
                                {formatTZS(opportunity.netPerUnit)} / unit
                              </p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                {formatPct(opportunity.marginPct, 1, false)} margin
                              </p>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <PanelFooter>
                  <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                    <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Estimates only: net return = (quantity × market price) − transport − loading
                      &amp; unloading − handling. Verified sample data as of {formatDate(DEMO_NOW, 'long')}.
                      Confirm transport costs with your transporter and the final price with your buyer.
                    </span>
                  </p>
                </PanelFooter>
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ComparePage() {
  return (
    <React.Suspense fallback={null}>
      <CompareContent />
    </React.Suspense>
  )
}
