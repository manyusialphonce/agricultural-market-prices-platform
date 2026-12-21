import Link from 'next/link'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { MyListings } from '@/components/marketplace/my-listings'
import { getFarmerListings, getListingRequestCounts } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'My listings' }

export default async function FarmerListingsPage() {
  const user = await requireRole('farmer')
  const [listings, counts] = await Promise.all([getFarmerListings(user.id), getListingRequestCounts(user.id)])
  const requestCounts = Object.fromEntries(Array.from(counts.entries()))

  return (
    <div>
      <PageHeader
        eyebrow="Produce listings"
        title="My listings"
        description="Publish what you have harvested, keep quantities and prices current, and track how buyers respond. New and edited listings are reviewed before going live."
        actions={
          <Link
            href="/farmer/listings/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Create listing
          </Link>
        }
      />
      <MyListings listings={listings} requestCounts={requestCounts} />
    </div>
  )
}
