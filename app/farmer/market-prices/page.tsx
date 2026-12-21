'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  ArrowUpRight,
  Clock,
  GitCompareArrows,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { useAppState } from '@/components/app-state'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Pagination,
  Segmented,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { TrendBadge, VerificationBadge } from '@/components/shared/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import {
  COMMODITIES,
  DEMO_NOW,
  MARKETS,
  REGIONS,
  demoDaysAgo,
  getCommodity,
  getMarketQuotes,
  type Commodity,
  type MarketQuote,
  type PriceType,
} from '@/lib/data'
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatTimeAgo,
  formatTZS,
} from '@/lib/format'
import { cn } from '@/lib/utils'

type Row = { commodity: Commodity; quote: MarketQuote; key: string }

type DateFilter = 'any' | 'today' | '7d' | '30d'

const PAGE_SIZE = 10

const PRICE_TYPE_OPTIONS = [
  { value: 'wholesale' as PriceType, label: 'Wholesale' },
  { value: 'retail' as PriceType, label: 'Retail' },
]

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
]

function MarketPricesContent() {
  const searchParams = useSearchParams()
  const { favoriteCommodities, toggleFavoriteCommodity } = useAppState()

  const [search, setSearch] = React.useState(() => searchParams.get('q') ?? '')
  const [commodityId, setCommodityId] = React.useState(
    () => searchParams.get('commodity') ?? 'all'
  )
  const [regionId, setRegionId] = React.useState('all')
  const [district, setDistrict] = React.useState('all')
  const [marketId, setMarketId] = React.useState('all')
  const [priceType, setPriceType] = React.useState<PriceType>('wholesale')
  const [dateFilter, setDateFilter] = React.useState<DateFilter>('any')
  const [page, setPage] = React.useState(1)

  const queryQ = searchParams.get('q')
  const queryCommodity = searchParams.get('commodity')

  React.useEffect(() => {
    if (queryQ !== null) setSearch(queryQ)
  }, [queryQ])

  React.useEffect(() => {
    if (queryCommodity) setCommodityId(queryCommodity)
  }, [queryCommodity])

  const regionOptions = React.useMemo(
    () => REGIONS.filter((region) => MARKETS.some((market) => market.regionId === region.id)),
    []
  )

  const districtOptions = React.useMemo(() => {
    const markets = MARKETS.filter((market) => regionId === 'all' || market.regionId === regionId)
    return Array.from(new Set(markets.map((market) => market.district))).sort()
  }, [regionId])

  const marketOptions = React.useMemo(
    () =>
      MARKETS.filter(
        (market) =>
          (regionId === 'all' || market.regionId === regionId) &&
          (district === 'all' || market.district === district)
      ),
    [regionId, district]
  )

  const rows = React.useMemo<Row[]>(() => {
    const query = search.trim().toLowerCase()
    const allowedDays =
      dateFilter === 'today' ? 0 : dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : null
    const commodityIds =
      commodityId === 'all' ? COMMODITIES.map((item) => item.id) : [commodityId]
    const output: Row[] = []

    for (const cid of commodityIds) {
      const commodity = getCommodity(cid)
      if (!commodity) continue
      for (const quote of getMarketQuotes(cid, priceType, 'latest')) {
        const market = quote.market
        if (regionId !== 'all' && market.regionId !== regionId) continue
        if (district !== 'all' && market.district !== district) continue
        if (marketId !== 'all' && market.id !== marketId) continue
        if (allowedDays !== null && demoDaysAgo(quote.observedAt) > allowedDays) continue
        if (query) {
          const haystack = [
            commodity.name,
            commodity.localName,
            commodity.category,
            market.name,
            quote.regionName,
            market.district,
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(query)) continue
        }
        output.push({ commodity, quote, key: `${cid}-${market.id}-${priceType}` })
      }
    }

    const order = new Map(COMMODITIES.map((item, index) => [item.id, index]))
    return output.sort(
      (a, b) =>
        (order.get(a.commodity.id) ?? 0) - (order.get(b.commodity.id) ?? 0) ||
        b.quote.price - a.quote.price
    )
  }, [commodityId, regionId, district, marketId, priceType, dateFilter, search])

  const cards = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return COMMODITIES.filter((commodity) => commodityId === 'all' || commodity.id === commodityId)
      .filter((commodity) => {
        const matchesText =
          !query ||
          [commodity.name, commodity.localName, commodity.category].join(' ').toLowerCase().includes(query)
        return matchesText || rows.some((row) => row.commodity.id === commodity.id)
      })
      .map((commodity) => {
        const matching = rows.filter((row) => row.commodity.id === commodity.id)
        if (!matching.length) return null
        const prices = matching.map((row) => row.quote.price)
        return {
          commodity,
          avg: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length),
          min: Math.min(...prices),
          max: Math.max(...prices),
          markets: matching.length,
          changePct:
            matching.reduce((sum, row) => sum + row.quote.changePct, 0) / matching.length,
        }
      })
      .filter((card): card is NonNullable<typeof card> => Boolean(card))
  }, [rows, commodityId, search])

  const activeFilters =
    (search ? 1 : 0) +
    (commodityId !== 'all' ? 1 : 0) +
    (regionId !== 'all' ? 1 : 0) +
    (district !== 'all' ? 1 : 0) +
    (marketId !== 'all' ? 1 : 0) +
    (dateFilter !== 'any' ? 1 : 0) +
    (priceType !== 'wholesale' ? 1 : 0)

  function resetFilters() {
    setSearch('')
    setCommodityId('all')
    setRegionId('all')
    setDistrict('all')
    setMarketId('all')
    setPriceType('wholesale')
    setDateFilter('any')
  }

  React.useEffect(() => {
    setPage(1)
  }, [commodityId, regionId, district, marketId, priceType, dateFilter, search])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function handleFavorite(commodity: Commodity) {
    const added = toggleFavoriteCommodity(commodity.id)
    if (added) toast.success(`${commodity.name} added to your favorites`)
    else toast(`${commodity.name} removed from your favorites`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Market prices"
        title="Market Prices"
        description="Find the latest recorded wholesale and retail price for any crop, in any market, region or district."
        actions={
          <>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5" aria-hidden="true" />
              As of {formatDate(DEMO_NOW, 'long')}, {formatTime(DEMO_NOW)} EAT
            </span>
            <Link
              href="/farmer/compare"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <GitCompareArrows className="size-4" aria-hidden="true" />
              Compare markets
            </Link>
          </>
        }
      />

      <DemoNotice />

      {/* Filters */}
      <Panel>
        <PanelHeader
          icon={Search}
          title="Filter prices"
          description="Narrow results by crop, location, market, price type and observation date."
          action={
            activeFilters > 0 ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters ({activeFilters})
              </button>
            ) : undefined
          }
        />
        <PanelBody className="grid gap-4 pt-3 md:grid-cols-2 xl:grid-cols-12">
          <div className="flex flex-col gap-1.5 xl:col-span-3">
            <Label htmlFor="price-search" className="text-[12.5px] font-medium text-muted-foreground">
              Search
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="price-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Crop, market or district…"
                className="h-9 pr-8 pl-9 text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <SearchX className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="price-commodity" className="text-[12.5px] font-medium text-muted-foreground">
              Commodity
            </Label>
            <NativeSelect
              id="price-commodity"
              value={commodityId}
              onChange={(event) => setCommodityId(event.target.value)}
            >
              <option value="all">All commodities</option>
              {COMMODITIES.map((commodity) => (
                <option key={commodity.id} value={commodity.id}>
                  {commodity.name} ({commodity.localName})
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="price-region" className="text-[12.5px] font-medium text-muted-foreground">
              Region
            </Label>
            <NativeSelect
              id="price-region"
              value={regionId}
              onChange={(event) => {
                setRegionId(event.target.value)
                setDistrict('all')
                setMarketId('all')
              }}
            >
              <option value="all">All regions</option>
              {regionOptions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="price-district" className="text-[12.5px] font-medium text-muted-foreground">
              District
            </Label>
            <NativeSelect
              id="price-district"
              value={district}
              onChange={(event) => {
                setDistrict(event.target.value)
                setMarketId('all')
              }}
            >
              <option value="all">All districts</option>
              {districtOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-3">
            <Label htmlFor="price-market" className="text-[12.5px] font-medium text-muted-foreground">
              Market
            </Label>
            <NativeSelect
              id="price-market"
              value={marketId}
              onChange={(event) => setMarketId(event.target.value)}
            >
              <option value="all">All markets ({marketOptions.length})</option>
              {marketOptions.map((market) => (
                <option key={market.id} value={market.id}>
                  {market.name} — {market.district}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-1 xl:col-span-5">
            <span className="text-[12.5px] font-medium text-muted-foreground">Price type</span>
            <Segmented
              options={PRICE_TYPE_OPTIONS}
              value={priceType}
              onChange={setPriceType}
              ariaLabel="Select price type"
              className="w-fit"
            />
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-4">
            <Label htmlFor="price-date" className="text-[12.5px] font-medium text-muted-foreground">
              Observation date
            </Label>
            <NativeSelect
              id="price-date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value as DateFilter)}
            >
              {DATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1.5 xl:col-span-3">
            <span className="text-[12.5px] font-medium text-muted-foreground">Unit information</span>
            <div className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-border px-3 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {commodityId === 'all'
                ? 'Per standard selling unit'
                : `Per ${getCommodity(commodityId)?.unit} (${getCommodity(commodityId)?.unitKg} kg)`}
            </div>
          </div>
        </PanelBody>
      </Panel>

      {/* Commodity cards */}
      {cards.length > 0 && (
        <section aria-label="Commodity price summaries">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                Commodity overview
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Averages across the markets that match your filters · {priceType} prices
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Select a card to focus the table on that commodity
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const favorite = favoriteCommodities.includes(card.commodity.id)
              const selected = commodityId === card.commodity.id
              return (
                <div key={card.commodity.id} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setCommodityId(selected ? 'all' : card.commodity.id)
                      setPage(1)
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'w-full rounded-2xl border bg-card p-3.5 text-left transition-all hover:border-ring/50 hover:shadow-[0_12px_30px_-20px_rgba(15,23,42,0.35)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                      selected ? 'border-primary ring-1 ring-primary' : 'border-border'
                    )}
                  >
                    <div className="flex items-center gap-3 pr-8">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={card.commodity.image}
                          alt={`${card.commodity.name} — representative photo`}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[15px] font-bold text-foreground">
                          {card.commodity.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {card.commodity.localName} · {card.markets} market{card.markets === 1 ? '' : 's'}
                        </span>
                      </span>
                    </div>
                    <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-border pt-3">
                      <div>
                        <p className="font-display text-xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                          {formatTZS(card.avg)}
                        </p>
                        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                          avg · per {card.commodity.unit}
                        </p>
                      </div>
                      <div className="text-right">
                        <TrendBadge value={card.changePct} />
                        <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                          {formatTZS(card.min, { compact: true })} – {formatTZS(card.max, { compact: true })}
                        </p>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFavorite(card.commodity)}
                    aria-label={favorite ? `Remove ${card.commodity.name} from favorites` : `Add ${card.commodity.name} to favorites`}
                    aria-pressed={favorite}
                    title={favorite ? 'Remove from favorites' : 'Save to favorites'}
                    className={cn(
                      'absolute top-2.5 right-2.5 inline-flex size-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                      favorite
                        ? 'bg-brand-soft text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Star className={cn('size-4', favorite && 'fill-current')} aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Price table */}
      <Panel>
        <PanelHeader
          icon={ShieldCheck}
          title="Latest price records"
          description={`${rows.length} market observation${rows.length === 1 ? '' : 's'} match your filters · ${priceType === 'wholesale' ? 'Wholesale' : 'Retail'} prices · latest verified record per market`}
        />
        {rows.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No prices match your filters"
            description="Try a different crop, clear the region or district filter, or widen the observation date range."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset all filters
              </button>
            }
          />
        ) : (
          <>
            <div className="mt-3 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2.5 pr-3 pl-5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Commodity
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Market
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Price (TZS)
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      7-day change
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Observed
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedRows.map(({ commodity, quote, key }) => (
                    <tr key={key} className="transition-colors hover:bg-muted/40">
                      <td className="py-3 pr-3 pl-5">
                        <div className="flex items-center gap-2.5">
                          <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <Image
                              src={commodity.image}
                              alt=""
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                              {commodity.name}
                            </p>
                            <p className="text-[11.5px] text-muted-foreground">
                              {commodity.localName} · per {commodity.unit}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                          {quote.market.name}
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {quote.regionName} · {quote.market.district}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <p className="font-display text-[14px] font-bold text-foreground tabular-nums">
                          {formatTZS(quote.price)}
                        </p>
                        <p className="text-[11px] text-muted-foreground capitalize">
                          {priceType} · {quote.market.type}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <TrendBadge value={quote.changePct} />
                        <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                          30d {formatTZS(quote.low30, { compact: true })}–{formatTZS(quote.high30, { compact: true })}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] whitespace-nowrap text-foreground">
                          {formatDate(quote.observedAt)}
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {formatTimeAgo(quote.observedAt)} · {quote.source}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <VerificationBadge status={quote.status} />
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {formatDateTime(quote.observedAt).split(' · ')[1]} EAT
                        </p>
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right">
                        <Link
                          href={`/farmer/compare?commodity=${commodity.id}&markets=${quote.market.id}`}
                          aria-label={`Compare ${commodity.name} across markets`}
                          title="Compare this commodity across markets"
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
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
                totalItems={rows.length}
                pageSize={PAGE_SIZE}
              />
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}

export default function MarketPricesPage() {
  return (
    <React.Suspense fallback={null}>
      <MarketPricesContent />
    </React.Suspense>
  )
}
