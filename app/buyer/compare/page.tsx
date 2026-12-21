import { PageHeader } from '@/components/marketplace/page-header'
import { CompareView, type CompareRow } from '@/components/marketplace/compare-view'
import { getAllCommoditySummaries, getCommoditySummary } from '@/lib/data'
import { getActiveListings } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Compare commodities' }

export default async function BuyerComparePage({
  searchParams,
}: {
  searchParams: Promise<{ commodities?: string }>
}) {
  await requireRole('buyer')
  const [{ commodities }, listings] = await Promise.all([searchParams, getActiveListings()])

  const wholesale = getAllCommoditySummaries('wholesale')
  const rows: CompareRow[] = wholesale.map((summary) => {
    const retail = getCommoditySummary(summary.commodity.id, 'retail')
    return {
      id: summary.commodity.id,
      name: summary.commodity.name,
      localName: summary.commodity.localName,
      category: summary.commodity.category,
      unit: summary.commodity.unit,
      unitKg: summary.commodity.unitKg,
      image: summary.commodity.image,
      wholesaleAvg: Math.round(summary.avg),
      retailAvg: Math.round(retail?.avg ?? summary.avg),
      changePct: summary.changePct,
      bestMarketName: summary.maxMarket.name,
      bestMarketPrice: Math.round(summary.max),
      listingCount: listings.filter((item) => item.commodityId === summary.commodity.id).length,
    }
  })

  return (
    <div>
      <PageHeader
        eyebrow="Price comparison"
        title="Compare commodities before you buy"
        description="See average wholesale and retail prices across recorded markets, normalised price per kilogram and where live listings are available."
      />
      <CompareView rows={rows} initial={(commodities ?? '').split(',').filter(Boolean)} />
    </div>
  )
}
