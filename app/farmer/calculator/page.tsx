'use client'

import * as React from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  ArrowRight,
  Calculator,
  CircleAlert,
  Coins,
  GitCompareArrows,
  Info,
  MapPin,
  PackageOpen,
  RotateCcw,
  Save,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react'
import { useAppState } from '@/components/app-state'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge, TrendBadge, VerificationBadge } from '@/components/shared/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import {
  COMMODITIES,
  CURRENT_FARMER,
  MARKETS,
  getCommodity,
  getMarket,
  getMarketQuotes,
  getRegion,
} from '@/lib/data'
import {
  DEFAULT_TRANSPORT_RATE,
  bestNetOpportunity,
  compareMarketReturns,
  computeReturn,
  distanceFromRegionToMarket,
} from '@/lib/calc'
import { formatDate, formatNumber, formatPct, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const INITIAL_COMMODITY = 'maize'
const INITIAL_MARKET = 'mwanjelwa'
const INITIAL_QUANTITY = 20
const LOADING_PER_UNIT = 800

function estimateFor(commodityId: string, marketId: string, quantity: number) {
  const commodity = getCommodity(commodityId)
  if (!commodity || quantity <= 0) return { transport: 0, loading: 0, distanceKm: 0 }
  const distanceKm = distanceFromRegionToMarket(CURRENT_FARMER.regionId, marketId)
  const transport = Math.round(((distanceKm * DEFAULT_TRANSPORT_RATE * commodity.unitKg) / 100) * quantity)
  return { transport, loading: Math.round(quantity * LOADING_PER_UNIT), distanceKm }
}

function parseAmount(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

const initialQuote = getMarketQuotes(INITIAL_COMMODITY, 'wholesale', 'latest').find(
  (quote) => quote.market.id === INITIAL_MARKET
)
const initialEstimate = estimateFor(INITIAL_COMMODITY, INITIAL_MARKET, INITIAL_QUANTITY)

export default function CalculatorPage() {
  const {
    savedCalculations,
    addCalculation,
    removeCalculation,
  } = useAppState()

  const [commodityId, setCommodityId] = React.useState(INITIAL_COMMODITY)
  const [marketId, setMarketId] = React.useState(INITIAL_MARKET)
  const [quantity, setQuantity] = React.useState(String(INITIAL_QUANTITY))
  const [price, setPrice] = React.useState(String(initialQuote?.price ?? ''))
  const [priceEdited, setPriceEdited] = React.useState(false)
  const [transport, setTransport] = React.useState(String(initialEstimate.transport))
  const [loading, setLoading] = React.useState(String(initialEstimate.loading))
  const [other, setOther] = React.useState('0')
  const [otherNote, setOtherNote] = React.useState('')
  const [autoCosts, setAutoCosts] = React.useState(true)

  const commodity = getCommodity(commodityId)!
  const market = getMarket(marketId)
  const region = getRegion(CURRENT_FARMER.regionId)!

  const quantityNumber = Number(quantity)
  const quantityValid = Number.isFinite(quantityNumber) && quantityNumber > 0
  const quantityValue = quantityValid ? Math.floor(quantityNumber) : 0
  const priceNumber = Number(price)
  const priceValid = Number.isFinite(priceNumber) && priceNumber > 0
  const priceValue = priceValid ? priceNumber : 0

  const transportValue = parseAmount(transport)
  const loadingValue = parseAmount(loading)
  const otherValue = parseAmount(other)

  const result = computeReturn({
    quantity: quantityValue,
    price: priceValue,
    transportCost: transportValue,
    loadingCost: loadingValue,
    otherCost: otherValue,
  })

  const latestQuote = getMarketQuotes(commodityId, 'wholesale', 'latest').find(
    (quote) => quote.market.id === marketId
  )

  const supportedMarkets = React.useMemo(
    () =>
      MARKETS.filter((item) => item.commodities.includes(commodityId)).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [commodityId]
  )

  // Re-estimate transport and loading from distance while costs are on "auto".
  React.useEffect(() => {
    if (!autoCosts) return
    const estimate = estimateFor(commodityId, marketId, quantityValue)
    setTransport(String(estimate.transport))
    setLoading(String(estimate.loading))
  }, [autoCosts, commodityId, marketId, quantityValue])

  // Keep the price in sync with the latest verified price while it has not been edited.
  React.useEffect(() => {
    if (priceEdited) return
    const quote = getMarketQuotes(commodityId, 'wholesale', 'latest').find(
      (item) => item.market.id === marketId
    )
    if (quote) setPrice(String(quote.price))
  }, [commodityId, marketId, priceEdited])

  const opportunities = React.useMemo(() => {
    if (!quantityValid) return []
    return compareMarketReturns({
      commodityId,
      priceType: 'wholesale',
      period: 'latest',
      marketIds: [],
      quantity: quantityValue,
      farmRegionId: region.id,
      otherCost: otherValue,
      transportRate: DEFAULT_TRANSPORT_RATE,
    })
  }, [commodityId, quantityValid, quantityValue, region.id, otherValue])

  const bestOpportunity = bestNetOpportunity(opportunities)
  const selectedOpportunity = opportunities.find(
    (opportunity) => opportunity.quote.market.id === marketId
  )
  const worseOrBetterDelta =
    bestOpportunity && selectedOpportunity
      ? bestOpportunity.net - selectedOpportunity.net
      : 0

  function handleCommodityChange(nextId: string) {
    setCommodityId(nextId)
    setPriceEdited(false)
    const supported = MARKETS.filter((item) => item.commodities.includes(nextId))
    if (!supported.some((item) => item.id === marketId) && supported[0]) {
      setMarketId(supported[0].id)
    }
  }

  function handleMarketChange(nextId: string) {
    setMarketId(nextId)
    setPriceEdited(false)
  }

  function handleSave() {
    if (!quantityValid || !priceValid || !market) return
    addCalculation({
      label: `${commodity.name} · ${formatNumber(quantityValue)} × ${commodity.unit} at ${market.name}`,
      commodityId,
      marketId,
      quantity: quantityValue,
      price: priceValue,
      gross: result.gross,
      totalCosts: result.totalCosts,
      net: result.net,
    })
    toast.success('Calculation saved to your list')
  }

  function resetAll() {
    setCommodityId(INITIAL_COMMODITY)
    setMarketId(INITIAL_MARKET)
    setQuantity(String(INITIAL_QUANTITY))
    setPriceEdited(false)
    setOther('0')
    setOtherNote('')
    setAutoCosts(true)
    const estimate = estimateFor(INITIAL_COMMODITY, INITIAL_MARKET, INITIAL_QUANTITY)
    setTransport(String(estimate.transport))
    setLoading(String(estimate.loading))
    setPrice(String(initialQuote?.price ?? ''))
  }

  const gross = result.gross
  const positiveNet = Math.max(0, result.net)
  const costsPct = gross > 0 ? (result.totalCosts / gross) * 100 : 0
  const segments = gross > 0
    ? [
        {
          label: 'Net return',
          value: positiveNet,
          pct: (positiveNet / gross) * 100,
          color: 'var(--brand-accent)',
        },
        {
          label: 'Transportation',
          value: transportValue,
          pct: (transportValue / gross) * 100,
          color: 'var(--info)',
        },
        {
          label: 'Loading & unloading',
          value: loadingValue,
          pct: (loadingValue / gross) * 100,
          color: 'var(--warning)',
        },
        {
          label: 'Other expenses',
          value: otherValue,
          pct: (otherValue / gross) * 100,
          color: 'var(--chart-4)',
        },
      ]
    : []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Selling calculator"
        title="Selling Returns Calculator"
        description="See what you will actually keep. Enter your quantity, market price and selling expenses to estimate gross revenue, total costs and your net return."
        actions={
          <Link
            href="/farmer/compare"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <GitCompareArrows className="size-4" aria-hidden="true" />
            Compare markets
          </Link>
        }
      />

      <DemoNotice />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Form */}
        <div className="min-w-0 xl:col-span-5">
          <Panel className="xl:sticky xl:top-24">
            <PanelHeader
              icon={Calculator}
              title="Your sale details"
              description="Prices and costs are prefilled from the demo dataset — adjust any value."
            />
            <PanelBody className="flex flex-col gap-4 pt-3">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="calc-commodity" className="text-[12.5px] font-medium text-muted-foreground">
                    Commodity
                  </Label>
                  <NativeSelect
                    id="calc-commodity"
                    value={commodityId}
                    onChange={(event) => handleCommodityChange(event.target.value)}
                  >
                    {COMMODITIES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.localName})
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="calc-quantity" className="text-[12.5px] font-medium text-muted-foreground">
                    Available quantity
                  </Label>
                  <div className="relative">
                    <Input
                      id="calc-quantity"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      aria-invalid={!quantityValid || undefined}
                      aria-describedby={!quantityValid ? 'calc-quantity-error' : undefined}
                      className="h-9 pr-[112px] text-sm tabular-nums"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 max-w-[100px] -translate-y-1/2 truncate text-xs text-muted-foreground">
                      × {commodity.unit}
                    </span>
                  </div>
                  {!quantityValid && (
                    <p id="calc-quantity-error" role="alert" className="text-xs text-destructive">
                      Enter the quantity you plan to sell.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="calc-market" className="text-[12.5px] font-medium text-muted-foreground">
                  Market where you plan to sell
                </Label>
                <NativeSelect
                  id="calc-market"
                  value={marketId}
                  onChange={(event) => handleMarketChange(event.target.value)}
                >
                  {supportedMarkets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — {getRegion(item.regionId)?.name}
                    </option>
                  ))}
                </NativeSelect>
                {latestQuote && (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
                    <span>
                      Latest verified wholesale:{' '}
                      <span className="font-medium text-foreground tabular-nums">
                        {formatTZS(latestQuote.price)}
                      </span>{' '}
                      per {commodity.unit}
                    </span>
                    <VerificationBadge status={latestQuote.status} />
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="calc-price" className="text-[12.5px] font-medium text-muted-foreground">
                    Market price per {commodity.unit} (TZS)
                  </Label>
                  {priceEdited && latestQuote && (
                    <button
                      type="button"
                      onClick={() => {
                        setPriceEdited(false)
                        setPrice(String(latestQuote.price))
                      }}
                      className="text-[11.5px] font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Use latest price ({formatTZS(latestQuote.price)})
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    TZS
                  </span>
                  <Input
                    id="calc-price"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={100}
                    value={price}
                    onChange={(event) => {
                      setPrice(event.target.value)
                      setPriceEdited(true)
                    }}
                    aria-invalid={!priceValid || undefined}
                    aria-describedby={!priceValid ? 'calc-price-error' : 'calc-price-hint'}
                    className="h-9 pl-11 text-sm tabular-nums"
                  />
                </div>
                {!priceValid ? (
                  <p id="calc-price-error" role="alert" className="text-xs text-destructive">
                    Enter a market price greater than zero.
                  </p>
                ) : (
                  <p id="calc-price-hint" className="text-[11.5px] text-muted-foreground">
                    Prefilled from the latest verified price. Edit it to test a buyer&apos;s offer.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Truck className="size-3.5 text-primary" aria-hidden="true" />
                    Selling expenses (TZS, total for this consignment)
                  </p>
                  <button
                    type="button"
                    onClick={() => setAutoCosts(true)}
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[11.5px] font-medium transition-colors',
                      autoCosts
                        ? 'bg-brand-soft text-primary'
                        : 'text-primary underline-offset-4 hover:underline'
                    )}
                  >
                    {autoCosts ? 'Auto-estimated from distance' : 'Re-estimate from distance'}
                  </button>
                </div>

                <div className="mt-3 flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="calc-transport" className="text-[12px] font-medium text-muted-foreground">
                      Transportation cost
                    </Label>
                    <Input
                      id="calc-transport"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={500}
                      value={transport}
                      onChange={(event) => {
                        setTransport(event.target.value)
                        setAutoCosts(false)
                      }}
                      className="h-9 text-sm tabular-nums"
                    />
                    <p className="text-[11.5px] text-muted-foreground">
                      About {estimateFor(commodityId, marketId, Math.max(1, quantityValue)).distanceKm} km
                      from {region.name} to {market?.name ?? 'market'} at TZS {DEFAULT_TRANSPORT_RATE}/km per 100 kg.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="calc-loading" className="text-[12px] font-medium text-muted-foreground">
                      Loading &amp; unloading
                    </Label>
                    <Input
                      id="calc-loading"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={500}
                      value={loading}
                      onChange={(event) => {
                        setLoading(event.target.value)
                        setAutoCosts(false)
                      }}
                      className="h-9 text-sm tabular-nums"
                    />
                    <p className="text-[11.5px] text-muted-foreground">
                      Estimated at {formatTZS(LOADING_PER_UNIT)} per {commodity.unit}.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="calc-other" className="text-[12px] font-medium text-muted-foreground">
                        Other selling expenses
                      </Label>
                      <Input
                        id="calc-other"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={500}
                        value={other}
                        onChange={(event) => setOther(event.target.value)}
                        className="h-9 text-sm tabular-nums"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="calc-other-note" className="text-[12px] font-medium text-muted-foreground">
                        Description <span className="font-normal">(optional)</span>
                      </Label>
                      <Input
                        id="calc-other-note"
                        type="text"
                        value={otherNote}
                        onChange={(event) => setOtherNote(event.target.value)}
                        placeholder="e.g. market levy, broker fee"
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {gross > 0 && result.net < 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Your estimated selling expenses ({formatTZS(result.totalCosts)}) are higher than
                    your gross revenue ({formatTZS(result.gross)}). At this price and cost level,
                    selling would make a loss of {formatTZS(Math.abs(result.net))}.
                  </span>
                </div>
              )}
            </PanelBody>
            <PanelFooter>
              <button
                type="button"
                onClick={handleSave}
                disabled={!quantityValid || !priceValid}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              >
                <Save className="size-4" aria-hidden="true" />
                Save calculation
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </button>
            </PanelFooter>
          </Panel>
        </div>

        {/* Results */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          <section
            aria-label="Estimated net return"
            className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-[0_20px_50px_-30px_rgba(20,83,45,0.7)] sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-[13px] font-medium opacity-85">
                  <Wallet className="size-4" aria-hidden="true" />
                  Estimated net return
                </p>
                <p className="mt-2 font-display text-[38px] leading-none font-extrabold tracking-tight tabular-nums sm:text-[46px]">
                  {formatTZS(result.net)}
                </p>
                <p className="mt-2.5 text-sm opacity-85">
                  {quantityValid && priceValid
                    ? `${formatNumber(quantityValue)} × ${commodity.unit} of ${commodity.name} at ${formatTZS(priceValue)} in ${market?.name ?? 'the selected market'}`
                    : 'Enter a quantity and market price to see your estimated net return.'}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-3 py-1 text-xs font-semibold tabular-nums">
                  {formatPct(result.marginPct, 1, false)} margin
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-3 py-1 text-xs font-semibold tabular-nums">
                  {formatPct(result.costRatioPct, 1, false)} selling costs
                </span>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-primary-foreground/15 pt-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs opacity-80">Net return per unit</dt>
                <dd className="mt-1 font-display text-lg leading-none font-bold tabular-nums">
                  {formatTZS(result.netPerUnit)}
                </dd>
              </div>
              <div>
                <dt className="text-xs opacity-80">Gross revenue</dt>
                <dd className="mt-1 font-display text-lg leading-none font-bold tabular-nums">
                  {formatTZS(result.gross)}
                </dd>
              </div>
              <div>
                <dt className="text-xs opacity-80">Total selling costs</dt>
                <dd className="mt-1 font-display text-lg leading-none font-bold tabular-nums">
                  {formatTZS(result.totalCosts)}
                </dd>
              </div>
            </dl>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Gross revenue"
              value={formatTZS(result.gross)}
              hint={`${formatNumber(quantityValue)} × ${formatTZS(priceValue)} per ${commodity.unit}`}
              icon={Coins}
              tone="info"
            />
            <StatCard
              label="Total selling expenses"
              value={formatTZS(result.totalCosts)}
              hint={`Transport, loading and other costs · ${formatPct(costsPct, 1, false)} of revenue`}
              icon={Truck}
              tone="warning"
            />
          </div>

          <Panel>
            <PanelHeader
              icon={Coins}
              title="Where the money goes"
              description="Each bar shows how your gross revenue is shared between costs and what you keep."
            />
            <PanelBody className="pt-3">
              {gross > 0 ? (
                <>
                  <div
                    className="flex h-4 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={segments
                      .map((segment) => `${segment.label} ${segment.pct.toFixed(0)}%`)
                      .join(', ')}
                  >
                    {segments.map((segment) =>
                      segment.pct > 0 ? (
                        <span
                          key={segment.label}
                          className="h-full first:rounded-l-full last:rounded-r-full"
                          style={{
                            width: `${Math.min(100, segment.pct)}%`,
                            background: segment.color,
                          }}
                        />
                      ) : null
                    )}
                  </div>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {segments.map((segment) => (
                      <li key={segment.label} className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="inline-flex items-center gap-2 text-muted-foreground">
                          <span
                            className="size-2.5 shrink-0 rounded-sm"
                            style={{ background: segment.color }}
                            aria-hidden="true"
                          />
                          {segment.label}
                        </span>
                        <span className="text-right">
                          <span className="font-medium text-foreground tabular-nums">
                            {formatTZS(segment.value)}
                          </span>
                          <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                            {formatPct(segment.pct, 0, false)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  {otherValue > 0 && otherNote.trim() && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Other expenses note: {otherNote.trim()}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Enter a valid quantity and market price to see the breakdown.
                </p>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              icon={Calculator}
              title="How this is calculated"
              description="The formulas behind your estimate"
            />
            <PanelBody className="pt-3">
              <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-border bg-muted/40 px-4 py-3">
                  <p className="font-mono text-[12.5px] leading-relaxed text-muted-foreground">
                    Gross Revenue = Quantity × Market Price
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">
                      {formatNumber(quantityValue)} × {formatTZS(priceValue)}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatTZS(result.gross)}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 px-4 py-3">
                  <p className="font-mono text-[12.5px] leading-relaxed text-muted-foreground">
                    Total Costs = Transportation + Loading/Unloading + Other Expenses
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="text-muted-foreground tabular-nums">
                      {formatTZS(transportValue, { compact: true })} +{' '}
                      {formatTZS(loadingValue, { compact: true })} +{' '}
                      {formatTZS(otherValue, { compact: true })}
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatTZS(result.totalCosts)}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-primary/25 bg-brand-soft px-4 py-3">
                  <p className="font-mono text-[12.5px] leading-relaxed text-muted-foreground">
                    Net Return = Gross Revenue − Total Costs
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="text-muted-foreground tabular-nums">
                      {formatTZS(result.gross)} − {formatTZS(result.totalCosts)}
                    </span>
                    <span className="font-display font-extrabold text-foreground tabular-nums">
                      {formatTZS(result.net)}
                    </span>
                  </p>
                </div>
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  These are estimates based only on the information you supplied. Prices, transport
                  and market charges change frequently — confirm them with your buyer, transporter
                  and market committee before selling.
                </span>
              </p>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              icon={GitCompareArrows}
              title="Best estimated selling opportunity"
              description={`The same consignment valued across markets trading ${commodity.name}, using your loading, other expenses and distance-based transport from ${region.name}.`}
              action={
                <Link
                  href={`/farmer/compare?commodity=${commodityId}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Full comparison
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {!quantityValid || opportunities.length === 0 ? (
              <EmptyState
                icon={PackageOpen}
                title="Enter a quantity to compare markets"
                description="We will value your consignment in every market that trades this commodity."
              />
            ) : (
              <>
                {bestOpportunity && (
                  <PanelBody className="pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-brand-soft px-4 py-3">
                      <div>
                        <p className="text-[11.5px] font-semibold tracking-wide text-primary uppercase">
                          Best estimated net return
                        </p>
                        <p className="mt-1 font-display text-lg font-extrabold tracking-tight text-foreground">
                          {bestOpportunity.quote.market.name}{' '}
                          <span className="text-muted-foreground">·</span>{' '}
                          <span className="tabular-nums">{formatTZS(bestOpportunity.net)}</span>
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3" aria-hidden="true" />
                          {formatTZS(bestOpportunity.quote.price)} per {commodity.unit} ·{' '}
                          {bestOpportunity.distanceKm} km from {region.name}
                        </p>
                      </div>
                      {selectedOpportunity && (
                        <div className="text-left sm:text-right">
                          {worseOrBetterDelta > 0 ? (
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              Selling at {market?.name} instead would leave you about{' '}
                              <span className="font-semibold text-foreground tabular-nums">
                                {formatTZS(worseOrBetterDelta)}
                              </span>{' '}
                              less.
                            </p>
                          ) : (
                            <Badge tone="success">Your selected market is the best estimate</Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </PanelBody>
                )}
                <div className="mt-2 overflow-x-auto border-t border-border">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th scope="col" className="py-2.5 pr-3 pl-5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Market
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Price / {commodity.unit}
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Est. costs
                        </th>
                        <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          Net return
                        </th>
                        <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                          7-day
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {opportunities.slice(0, 6).map((opportunity) => {
                        const isSelected = opportunity.quote.market.id === marketId
                        const isBest = opportunity.rank === 1
                        return (
                          <tr
                            key={opportunity.quote.market.id}
                            className={cn(
                              'transition-colors hover:bg-muted/40',
                              isBest && 'bg-brand-soft/50'
                            )}
                          >
                            <td className="py-3 pr-3 pl-5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13px] font-semibold text-foreground">
                                  {opportunity.quote.market.name}
                                </span>
                                {isBest && <Badge tone="success">Best net</Badge>}
                                {isSelected && <Badge tone="neutral">Your selection</Badge>}
                              </div>
                              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                                {opportunity.quote.regionName} · {opportunity.distanceKm} km
                              </p>
                            </td>
                            <td className="px-3 py-3 text-right text-[13px] whitespace-nowrap text-foreground tabular-nums">
                              {formatTZS(opportunity.quote.price)}
                            </td>
                            <td className="px-3 py-3 text-right text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
                              {formatTZS(opportunity.totalCosts)}
                            </td>
                            <td
                              className={cn(
                                'px-3 py-3 text-right font-display text-[14px] font-extrabold whitespace-nowrap tabular-nums',
                                opportunity.net >= 0 ? 'text-foreground' : 'text-destructive'
                              )}
                            >
                              {formatTZS(opportunity.net)}
                            </td>
                            <td className="py-3 pr-5 pl-3 text-right">
                              <TrendBadge value={opportunity.quote.changePct} />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <PanelFooter>
                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    Transport estimated from {region.name} at TZS {DEFAULT_TRANSPORT_RATE}/km per 100 kg
                    plus each market&apos;s handling fee; loading at {formatTZS(LOADING_PER_UNIT)} per
                    unit and your other expenses are included. Estimates only.
                  </p>
                </PanelFooter>
              </>
            )}
          </Panel>
        </div>
      </div>

      <Panel>
        <PanelHeader
          icon={Save}
          title="Saved calculations"
          description="Calculations you have saved during this session. Saved items are demo-only and reset on reload."
        />
        {savedCalculations.length === 0 ? (
          <EmptyState
            icon={Save}
            title="No saved calculations yet"
            description="Press “Save calculation” to keep a scenario here for quick reference."
          />
        ) : (
          <div className="mt-3 overflow-x-auto border-t border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="py-2.5 pr-3 pl-5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Scenario
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Gross revenue
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Total costs
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Net return
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Saved
                  </th>
                  <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {savedCalculations.map((calculation) => (
                  <tr key={calculation.id} className="transition-colors hover:bg-muted/40">
                    <td className="py-3 pr-3 pl-5">
                      <p className="text-[13px] font-semibold text-foreground">{calculation.label}</p>
                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                        {formatNumber(calculation.quantity)} ×{' '}
                        {formatTZS(calculation.price)} per unit
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right text-[13px] text-foreground tabular-nums">
                      {formatTZS(calculation.gross)}
                    </td>
                    <td className="px-3 py-3 text-right text-[13px] text-muted-foreground tabular-nums">
                      {formatTZS(calculation.totalCosts)}
                    </td>
                    <td
                      className={cn(
                        'px-3 py-3 text-right font-display text-[14px] font-extrabold tabular-nums',
                        calculation.net >= 0 ? 'text-foreground' : 'text-destructive'
                      )}
                    >
                      {formatTZS(calculation.net)}
                    </td>
                    <td className="px-3 py-3 text-[12.5px] whitespace-nowrap text-muted-foreground">
                      {formatDate(calculation.createdAt)}
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          removeCalculation(calculation.id)
                          toast('Saved calculation removed')
                        }}
                        aria-label={`Remove ${calculation.label}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
