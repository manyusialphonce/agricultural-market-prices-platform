'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Bookmark,
  Calculator,
  GitCompareArrows,
  History,
  Package,
  ShieldCheck,
  Store,
  TrendingUp,
  Wallet,
  Wheat,
} from 'lucide-react'
import { useAppState } from '@/components/app-state'
import { PageHeader, StatCard, EmptyState } from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { TrendBadge, VerificationBadge } from '@/components/shared/status-badge'
import { PriceTrendCard } from '@/components/farmer/price-trend-card'
import { MarketMiniCompare } from '@/components/farmer/market-mini-compare'
import {
  CURRENT_FARMER,
  DEMO_NOW,
  getAllCommoditySummaries,
  getMarketQuotes,
  getRecentRecords,
} from '@/lib/data'
import { bestNetOpportunity, compareMarketReturns } from '@/lib/calc'
import {
  formatDate,
  formatNumber,
  formatPct,
  formatTimeAgo,
  formatTZS,
  initials,
} from '@/lib/format'
import { cn } from '@/lib/utils'

function hoursAgo(hours: number) {
  return new Date(DEMO_NOW.getTime() - hours * 3600000).toISOString()
}

const QUICK_ACTIONS = [
  {
    href: '/farmer/market-prices',
    label: 'Explore market prices',
    icon: Store,
    tone: 'bg-brand-soft text-primary',
  },
  {
    href: '/farmer/compare',
    label: 'Compare markets',
    icon: GitCompareArrows,
    tone: 'bg-info-soft text-info',
  },
  {
    href: '/farmer/calculator',
    label: 'Estimate net returns',
    icon: Calculator,
    tone: 'bg-warning-soft text-amber-700 dark:text-amber-300',
  },
  {
    href: '/farmer/price-history',
    label: 'Review price history',
    icon: History,
    tone: 'bg-muted text-muted-foreground',
  },
]

export default function FarmerDashboardPage() {
  const { favoriteCommodities, notifications } = useAppState()
  const unread = notifications.filter((notification) => !notification.read).length

  const summaries = getAllCommoditySummaries('wholesale')
  const maizeSummary = summaries.find((summary) => summary.commodity.id === 'maize')!
  const tomatoSummary = summaries.find((summary) => summary.commodity.id === 'tomatoes')!
  const maizeQuotes = getMarketQuotes('maize', 'wholesale', 'latest')
  const bestMaize = maizeQuotes[0]

  const opportunities = compareMarketReturns({
    commodityId: 'maize',
    priceType: 'wholesale',
    period: 'latest',
    marketIds: [],
    quantity: 30,
    farmRegionId: CURRENT_FARMER.regionId,
  })
  const bestNet = bestNetOpportunity(opportunities)!

  const recentlyUpdated = [...summaries]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5)

  const latestRows = React.useMemo(() => {
    const seen = new Set<string>()
    const rows = []
    for (const record of getRecentRecords(80)) {
      if (record.status === 'rejected') continue
      if (seen.has(record.commodityId)) continue
      seen.add(record.commodityId)
      rows.push(record)
      if (rows.length === 6) break
    }
    return rows
  }, [])

  const highestPriceRows = ['maize', 'beans', 'tomatoes', 'onions', 'sesame'].map((id) => {
    const quotes = getMarketQuotes(id, 'wholesale', 'latest')
    return { summary: summaries.find((item) => item.commodity.id === id)!, quote: quotes[0] }
  })

  const favoriteSummaries = favoriteCommodities
    .map((id) => summaries.find((summary) => summary.commodity.id === id))
    .filter((summary): summary is (typeof summaries)[number] => Boolean(summary))
    .slice(0, 4)

  const activity = [
    {
      icon: Store,
      tone: 'bg-brand-soft text-primary',
      title: `${bestMaize.market.name} updated maize prices`,
      detail: `${formatTZS(bestMaize.price)} per 90 kg bag · wholesale`,
      time: bestMaize.observedAt,
    },
    {
      icon: GitCompareArrows,
      tone: 'bg-info-soft text-info',
      title: 'You saved a market comparison',
      detail: 'Maize · 30 bags from Iringa',
      time: hoursAgo(20),
    },
    {
      icon: tomatoSummary.changePct < 0 ? ArrowDownRight : ArrowUpRight,
      tone: tomatoSummary.changePct < 0 ? 'bg-danger-soft text-destructive' : 'bg-positive-soft text-positive',
      title:
        tomatoSummary.changePct < 0
          ? 'Tomatoes eased this week'
          : 'Tomatoes moved higher this week',
      detail: `${formatPct(tomatoSummary.changePct)} over 7 days · national average`,
      time: hoursAgo(9),
    },
    {
      icon: ShieldCheck,
      tone: 'bg-positive-soft text-positive',
      title: 'Beans price verified at Mwanjelwa Market',
      detail: 'Wholesale · 100 kg bag · market committee',
      time: hoursAgo(26),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Overview"
        title={`Habari, ${CURRENT_FARMER.name.split(' ')[0]}`}
        description={`Here is your market intelligence for ${formatDate(DEMO_NOW, 'long')}. Sample demo data covering the crops you follow in ${CURRENT_FARMER.district}, ${CURRENT_FARMER.regionId === 'iringa' ? 'Iringa' : CURRENT_FARMER.regionId}.`}
        actions={
          <>
            <Link
              href="/farmer/compare"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <GitCompareArrows className="size-4" aria-hidden="true" />
              Compare markets
            </Link>
            <Link
              href="/farmer/calculator"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Calculator className="size-4" aria-hidden="true" />
              Calculate returns
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={`${maizeSummary.commodity.name} national average`}
          value={formatTZS(maizeSummary.avg)}
          hint={`per ${maizeSummary.commodity.unit} · wholesale`}
          icon={Wheat}
          trend={maizeSummary.changePct}
          trendLabel="7-day change"
        />
        <StatCard
          label="Highest maize price today"
          value={formatTZS(bestMaize.price)}
          hint={`${bestMaize.market.name} · ${bestMaize.regionName}`}
          icon={TrendingUp}
          tone="info"
          trend={bestMaize.changePct}
        />
        <StatCard
          label="Best estimated net · 30 bags"
          value={formatTZS(bestNet.net, { compact: true })}
          hint={`${bestNet.quote.market.name} from Iringa · after costs`}
          icon={Wallet}
          tone="neutral"
          href="/farmer/calculator"
        />
        <StatCard
          label="Unread alerts"
          value={formatNumber(unread)}
          hint="Price moves and market announcements"
          icon={BellRing}
          tone="warning"
          href="/farmer/notifications"
        />
      </div>

      <Panel className="p-2">
        <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <span className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-lg', action.tone)}>
                <action.icon className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[13.5px] font-medium text-foreground">{action.label}</span>
              <ArrowRight
                className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <PriceTrendCard />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Activity}
              title="Recently updated"
              description="Commodities with the freshest price observations"
            />
            <PanelBody className="flex-1 pt-2">
              <ul className="flex flex-col divide-y divide-border">
                {recentlyUpdated.map((summary) => (
                  <li key={summary.commodity.id}>
                    <Link
                      href={`/farmer/market-prices?commodity=${summary.commodity.id}`}
                      className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={summary.commodity.image}
                          alt=""
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-foreground">
                          {summary.commodity.name}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          Updated {formatTimeAgo(summary.updatedAt)} · {summary.marketCount} markets
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-display text-[13.5px] font-bold text-foreground tabular-nums">
                          {formatTZS(summary.avg)}
                        </span>
                        <span className="mt-0.5 flex justify-end">
                          <TrendBadge value={summary.changePct} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                Times shown relative to the demo clock (21 Dec 2026, 08:30 EAT).
              </span>
            </PanelFooter>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Package}
              title="Latest recorded prices"
              description="Most recent observations across tracked markets"
              action={
                <Link
                  href="/farmer/market-prices"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <div className="mt-3 flex-1 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2.5 pr-3 pl-5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Commodity
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Market
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Price
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Observed
                    </th>
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {latestRows.map((record) => (
                    <tr key={record.id} className="transition-colors hover:bg-muted/40">
                      <td className="py-3 pr-3 pl-5">
                        <div className="flex items-center gap-2.5">
                          <span className="relative size-8 shrink-0 overflow-hidden rounded-lg bg-muted">
                            <Image
                              src={record.commodity.image}
                              alt=""
                              fill
                              sizes="32px"
                              className="object-cover"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                              {record.commodity.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground capitalize">
                              {record.priceType}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] font-medium text-foreground">{record.market.name}</p>
                        <p className="text-[11.5px] text-muted-foreground">{record.regionName}</p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <p className="text-[13px] font-semibold text-foreground tabular-nums">
                          {formatTZS(record.price)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">per {record.unit}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] text-foreground">{formatDate(record.observedAt)}</p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {formatTimeAgo(record.observedAt)}
                        </p>
                      </td>
                      <td className="py-3 pr-5 pl-3">
                        <VerificationBadge status={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
        <div className="min-w-0 lg:col-span-5">
          <MarketMiniCompare />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={Bookmark}
              title="Saved commodities"
              description="Quick access to the crops you follow"
              action={
                <Link
                  href="/farmer/favorites"
                  className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  Manage
                </Link>
              }
            />
            <PanelBody className="flex-1 pt-2">
              {favoriteSummaries.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No saved commodities yet"
                  description="Save a crop from the market prices page to see it here."
                  className="py-8"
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
                <ul className="flex flex-col divide-y divide-border">
                  {favoriteSummaries.map((summary) => (
                    <li key={summary.commodity.id}>
                      <Link
                        href={`/farmer/market-prices?commodity=${summary.commodity.id}`}
                        className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted"
                      >
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-muted">
                          <Image
                            src={summary.commodity.image}
                            alt=""
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-semibold text-foreground">
                            {summary.commodity.name}
                          </span>
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {formatTZS(summary.avg)} / {summary.commodity.unit}
                          </span>
                        </span>
                        <TrendBadge value={summary.changePct} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={TrendingUp}
              title="Highest available prices"
              description="Best wholesale quote per commodity today"
            />
            <PanelBody className="flex-1 pt-2">
              <ul className="flex flex-col divide-y divide-border">
                {highestPriceRows.map(({ summary, quote }) => (
                  <li key={summary.commodity.id} className="flex items-center gap-3 py-3 first:pt-1">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <Image
                        src={summary.commodity.image}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-foreground">
                        {summary.commodity.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {quote.market.name} · per {summary.commodity.unit}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-[13.5px] font-bold text-foreground tabular-nums">
                        {formatTZS(quote.price)}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        avg {formatTZS(summary.avg, { compact: true })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </PanelBody>
          </Panel>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={History}
              title="Recent activity"
              description="Your latest updates and alerts"
            />
            <PanelBody className="flex-1">
              <ol className="flex flex-col gap-4">
                {activity.map((item, index) => (
                  <li key={index} className="flex gap-3">
                    <span className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-lg', item.tone)}>
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] leading-snug font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                    <span className="shrink-0 pt-0.5 text-[11px] whitespace-nowrap text-muted-foreground">
                      {formatTimeAgo(item.time)}
                    </span>
                  </li>
                ))}
              </ol>
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                Signed in as {CURRENT_FARMER.name} · {initials(CURRENT_FARMER.name)}
              </span>
            </PanelFooter>
          </Panel>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        All prices, changes and returns shown on this dashboard are illustrative sample data for the
        ShambaPulse prototype and are not verified real-time market information.
      </p>

    </div>
  )
}
