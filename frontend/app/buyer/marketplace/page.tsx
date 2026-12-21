import { PageHeader } from '@/components/marketplace/page-header'
import { ListingBrowser } from '@/components/marketplace/listing-browser'
import { getActiveListings } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Marketplace' }

export default async function BuyerMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; commodity?: string }>
}) {
  await requireRole('buyer')
  const [{ q, commodity }, listings] = await Promise.all([searchParams, getActiveListings()])

  return (
    <div>
      <PageHeader
        eyebrow="Buyer marketplace"
        title="Fresh produce from verified farmers"
        description="Every listing is reviewed by the ShambaPulse team before it appears here. Filter by commodity, region and price, then send a purchase request or negotiate directly with the farmer."
      />
      <ListingBrowser listings={listings} initialQuery={q ?? ''} initialCommodity={commodity ?? ''} />
    </div>
  )
}
