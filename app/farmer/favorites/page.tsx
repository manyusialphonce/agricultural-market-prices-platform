'use client'

import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calculator,
  GitCompareArrows,
  MapPin,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useAppState } from '@/components/app-state'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { Badge, TrendBadge } from '@/components/shared/status-badge'
import { COMMODITIES, getMarket, getAllCommoditySummaries, getRegion } from '@/lib/data'
import { formatDate, formatNumber, formatTZS } from '@/lib/format'

const MARKET_TYPE_LABELS: Record<string, string> = {
  urban: 'Urban market',
  assembly: 'Assembly market',
  border: 'Border market',
}

export default function FavoritesPage() {
  const {
    favoriteCommodities,
    favoriteMarkets,
    savedComparisons,
    savedCalculations,
    toggleFavoriteCommodity,
    toggleFavoriteMarket,
    removeComparison,
    removeCalculation,
  } = useAppState()

  const summaries = getAllCommoditySummaries('wholesale')
  const commodityCards = favoriteCommodities
    .map((id) => summaries.find((summary) => summary.commodity.id === id))
    .filter((summary): summary is (typeof summaries)[number] => Boolean(summary))

  const marketCards = favoriteMarkets
    .map((id) => getMarket(id))
    .filter((market): market is NonNullable<typeof market> => Boolean(market))

  function removeCommodity(commodityId: string) {
    const added = toggleFavoriteCommodity(commodityId)
    if (!added) {
      const name = COMMODITIES.find((item) => item.id === commodityId)?.name ?? 'Commodity'
      toast(`${name} removed from favorites`, {
        action: { label: 'Undo', onClick: () => toggleFavoriteCommodity(commodityId) },
      })
    }
  }

  function removeMarket(marketId: string) {
    const added = toggleFavoriteMarket(marketId)
    if (!added) {
      const name = getMarket(marketId)?.name ?? 'Market'
      toast(`${name} removed from favorites`, {
        action: { label: 'Undo', onClick: () => toggleFavoriteMarket(marketId) },
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="My favorites"
        title="My Favorites"
        description="Your saved commodities, markets, comparisons and calculations — ready for quick access when you are ready to sell."
        actions={
          <Link
            href="/farmer/market-prices"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Browse market prices
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <DemoNotice>
        Favorites and saved work live in this browser session only for the prototype — they reset
        when you reload the page.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Favorite commodities"
          value={formatNumber(commodityCards.length)}
          hint="Crops you follow"
          icon={Star}
          tone="brand"
          href="#favorite-commodities"
        />
        <StatCard
          label="Favorite markets"
          value={formatNumber(marketCards.length)}
          hint="Markets you keep an eye on"
          icon={Store}
          tone="info"
          href="#favorite-markets"
        />
        <StatCard
          label="Saved comparisons"
          value={formatNumber(savedComparisons.length)}
          hint="Market comparisons you saved"
          icon={GitCompareArrows}
          tone="neutral"
          href="#saved-comparisons"
        />
        <StatCard
          label="Saved calculations"
          value={formatNumber(savedCalculations.length)}
          hint="Selling return scenarios"
          icon={Calculator}
          tone="warning"
          href="#saved-calculations"
        />
      </div>

      {/* Favorite commodities */}
      <section id="favorite-commodities" className="scroll-mt-24">
        <Panel>
          <PanelHeader
            icon={Star}
            title="Favorite commodities"
            description="Quick access to current average prices and 7-day movement for the crops you grow or sell."
          />
          <PanelBody className="pt-3">
            {commodityCards.length === 0 ? (
              <EmptyState
                icon={Star}
                title="No favorite commodities yet"
                description="Tap the star on any commodity card in Market Prices to save it here."
                action={
                  <Link
                    href="/farmer/market-prices"
                    className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
                  >
                    Browse commodities
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {commodityCards.map((summary) => (
                  <div
                    key={summary.commodity.id}
                    className="relative rounded-2xl border border-border bg-background p-3.5"
                  >
                    <div className="flex items-start gap-3 pr-8">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={summary.commodity.image}
                          alt={`${summary.commodity.name} — representative photo`}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] font-bold text-foreground">
                          {summary.commodity.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {summary.commodity.localName} · {summary.commodity.category}
                        </p>
                        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                          {summary.marketCount} markets · updated {formatDate(summary.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-border pt-3">
                      <div>
                        <p className="font-display text-xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                          {formatTZS(summary.avg)}
                        </p>
                        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                          avg · per {summary.commodity.unit}
                        </p>
                      </div>
                      <TrendBadge value={summary.changePct} label="7-day change" />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Link
                        href={`/farmer/market-prices?commodity=${summary.commodity.id}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                      >
                        View prices
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/farmer/compare?commodity=${summary.commodity.id}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                      >
                        Compare
                        <GitCompareArrows className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCommodity(summary.commodity.id)}
                      aria-label={`Remove ${summary.commodity.name} from favorites`}
                      title="Remove from favorites"
                      className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-lg bg-brand-soft text-primary transition-colors hover:bg-danger-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <Star className="size-4 fill-current" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </PanelBody>
        </Panel>
      </section>

      {/* Favorite markets */}
      <section id="favorite-markets" className="scroll-mt-24">
        <Panel>
          <PanelHeader
            icon={Store}
            title="Favorite markets"
            description="Markets you want to keep an eye on, with the commodities they trade and their typical handling fee."
          />
          <PanelBody className="pt-3">
            {marketCards.length === 0 ? (
              <EmptyState
                icon={Store}
                title="No favorite markets yet"
                description="Save a market while comparing prices to see it here."
                action={
                  <Link
                    href="/farmer/compare"
                    className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
                  >
                    Compare markets
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {marketCards.map((market) => {
                  const region = getRegion(market.regionId)
                  const traded = COMMODITIES.filter((commodity) =>
                    market.commodities.includes(commodity.id)
                  )
                  const compareCommodity = market.commodities.includes('maize')
                    ? 'maize'
                    : market.commodities[0]
                  return (
                    <div
                      key={market.id}
                      className="relative rounded-2xl border border-border bg-background p-4"
                    >
                      <div className="pr-10">
                        <Badge tone={market.type === 'urban' ? 'info' : 'brand'}>
                          {MARKET_TYPE_LABELS[market.type]}
                        </Badge>
                        <h3 className="mt-2 font-display text-[15px] font-bold text-foreground">
                          {market.name}
                        </h3>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3" aria-hidden="true" />
                          {region?.name} · {market.district}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {traded.slice(0, 4).map((commodity) => (
                          <span
                            key={commodity.id}
                            className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {commodity.name}
                          </span>
                        ))}
                        {traded.length > 4 && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            +{traded.length - 4} more
                          </span>
                        )}
                      </div>
                      <dl className="mt-3.5 grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Handling fee</dt>
                          <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                            {formatTZS(market.handlingFee)} / unit
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Weekly volume</dt>
                          <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                            {formatNumber(market.weeklyVolumeTons)} tonnes
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-3.5 flex items-center gap-2">
                        <Link
                          href={`/farmer/market-prices?q=${encodeURIComponent(market.name)}`}
                          className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          View prices
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/farmer/compare?commodity=${compareCommodity}&markets=${market.id}`}
                          className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          Compare
                          <GitCompareArrows className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMarket(market.id)}
                        aria-label={`Remove ${market.name} from favorites`}
                        title="Remove from favorites"
                        className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-lg bg-brand-soft text-primary transition-colors hover:bg-danger-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <Bookmark className="size-4 fill-current" aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </PanelBody>
        </Panel>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Saved comparisons */}
        <section id="saved-comparisons" className="scroll-mt-24">
          <Panel className="h-full">
            <PanelHeader
              icon={GitCompareArrows}
              title="Saved comparisons"
              description="Market comparisons you saved from the Compare Markets page."
            />
            <PanelBody className="pt-3">
              {savedComparisons.length === 0 ? (
                <EmptyState
                  icon={GitCompareArrows}
                  title="No saved comparisons"
                  description="Build a comparison on the Compare Markets page and save it to keep it here."
                  action={
                    <Link
                      href="/farmer/compare"
                      className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
                    >
                      Compare markets
                    </Link>
                  }
                />
              ) : (
                <ul className="flex flex-col gap-3">
                  {savedComparisons.map((comparison) => {
                    const commodity = COMMODITIES.find((item) => item.id === comparison.commodityId)
                    const bestNetMarket = getMarket(comparison.bestNetMarketId)
                    const bestPriceMarket = getMarket(comparison.bestPriceMarketId)
                    return (
                      <li
                        key={comparison.id}
                        className="rounded-2xl border border-border bg-background p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-display text-[14px] font-bold text-foreground">
                              {comparison.label}
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {comparison.marketIds.length} markets ·{' '}
                              {comparison.priceType === 'wholesale' ? 'Wholesale' : 'Retail'} prices ·
                              saved {formatDate(comparison.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              removeComparison(comparison.id)
                              toast('Saved comparison removed')
                            }}
                            aria-label={`Remove saved comparison ${comparison.label}`}
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="mt-3 grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-info-soft px-3 py-2.5">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-info uppercase">
                              <TrendingUp className="size-3.5" aria-hidden="true" />
                              Highest price
                            </p>
                            <p className="mt-1 text-[13px] font-semibold text-foreground">
                              {bestPriceMarket?.name ?? '—'}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {formatTZS(comparison.bestPrice)} per {commodity?.unit}
                            </p>
                          </div>
                          <div className="rounded-xl bg-brand-soft px-3 py-2.5">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-primary uppercase">
                              <Wallet className="size-3.5" aria-hidden="true" />
                              Best net return
                            </p>
                            <p className="mt-1 text-[13px] font-semibold text-foreground">
                              {bestNetMarket?.name ?? '—'}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {formatTZS(comparison.bestNet)} for {formatNumber(comparison.quantity)} ×{' '}
                              {commodity?.unit}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={`/farmer/compare?commodity=${comparison.commodityId}&markets=${comparison.marketIds.join(',')}`}
                          className="mt-3 inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          Open comparison
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </section>

        {/* Saved calculations */}
        <section id="saved-calculations" className="scroll-mt-24">
          <Panel className="h-full">
            <PanelHeader
              icon={Calculator}
              title="Saved calculations"
              description="Selling return scenarios you saved from the calculator."
            />
            <PanelBody className="pt-3">
              {savedCalculations.length === 0 ? (
                <EmptyState
                  icon={Calculator}
                  title="No saved calculations"
                  description="Estimate your net return on the Selling Calculator page and save it here."
                  action={
                    <Link
                      href="/farmer/calculator"
                      className="inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
                    >
                      Open calculator
                    </Link>
                  }
                />
              ) : (
                <ul className="flex flex-col gap-3">
                  {savedCalculations.map((calculation) => (
                    <li
                      key={calculation.id}
                      className="rounded-2xl border border-border bg-background p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-[14px] font-bold text-foreground">
                            {calculation.label}
                          </h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatNumber(calculation.quantity)} × {formatTZS(calculation.price)} per
                            unit · saved {formatDate(calculation.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeCalculation(calculation.id)
                            toast('Saved calculation removed')
                          }}
                          aria-label={`Remove saved calculation ${calculation.label}`}
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
                        <div>
                          <dt className="text-[11px] text-muted-foreground">Gross revenue</dt>
                          <dd className="mt-0.5 text-[13px] font-medium text-foreground tabular-nums">
                            {formatTZS(calculation.gross)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted-foreground">Total costs</dt>
                          <dd className="mt-0.5 text-[13px] font-medium text-foreground tabular-nums">
                            {formatTZS(calculation.totalCosts)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted-foreground">Net return</dt>
                          <dd
                            className={
                              calculation.net >= 0
                                ? 'mt-0.5 font-display text-[15px] font-extrabold text-foreground tabular-nums'
                                : 'mt-0.5 font-display text-[15px] font-extrabold text-destructive tabular-nums'
                            }
                          >
                            {formatTZS(calculation.net)}
                          </dd>
                        </div>
                      </dl>
                      <Link
                        href="/farmer/calculator"
                        className="mt-3 inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                      >
                        Open calculator
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </section>
      </div>
    </div>
  )
}
