'use client'

import Link from 'next/link'
import { ArrowRight, GitCompareArrows } from 'lucide-react'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { ComparisonBarChart, type BarDatum } from '@/components/charts/comparison-bar-chart'
import { bestNetOpportunity, compareMarketReturns } from '@/lib/calc'
import { CURRENT_FARMER, getCommodity, getMarketQuotes, getRegion } from '@/lib/data'
import { formatTZS } from '@/lib/format'

function shortName(name: string) {
  return name.replace(' Central Market', '').replace(' Market', '')
}

export function MarketMiniCompare({
  commodityId = 'maize',
  limit = 5,
  regionId = CURRENT_FARMER.regionId,
}: {
  commodityId?: string
  limit?: number
  regionId?: string
}) {
  const commodity = getCommodity(commodityId)
  const region = getRegion(regionId)
  const quotes = getMarketQuotes(commodityId, 'wholesale', 'latest').slice(0, limit)
  const opportunities = compareMarketReturns({
    commodityId,
    priceType: 'wholesale',
    period: 'latest',
    marketIds: quotes.map((quote) => quote.market.id),
    quantity: 30,
    farmRegionId: regionId,
  })
  const bestNet = bestNetOpportunity(opportunities)

  const data: BarDatum[] = quotes.map((quote, index) => ({
    label: shortName(quote.market.name),
    value: quote.price,
    highlighted: index === 0,
    sublabel: `${quote.regionName} · ${quote.market.name}`,
  }))

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader
        icon={GitCompareArrows}
        title="Market comparison"
        description={`${commodity?.name} · latest wholesale price per ${commodity?.unit}`}
      />
      <PanelBody className="flex-1">
        <ComparisonBarChart data={data} yWidth={108} />
      </PanelBody>
      <PanelFooter className="flex-col items-start gap-1.5">
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Highest price:</span>{' '}
          {quotes[0]?.market.name} at {formatTZS(quotes[0]?.price ?? 0)}
        </p>
        {bestNet && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Highest estimated net return</span> for 30
            bags from {region?.name}: {bestNet.quote.market.name} (
            {formatTZS(bestNet.net, { compact: true })})
          </p>
        )}
        <Link
          href={`/farmer/compare?commodity=${commodityId}`}
          className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
          Compare all markets
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </PanelFooter>
    </Panel>
  )
}
