import { PageHeader } from '@/components/marketplace/page-header'
import { ListingModerator } from '@/components/admin/listing-moderator'
import { getAllListingsForAdmin } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Listing moderation' }

export default async function AdminListingsPage() {
  await requireRole('administrator')
  const listings = await getAllListingsForAdmin()
  const pending = listings.filter((item) => item.status === 'pending').length

  return (
    <div>
      <PageHeader
        eyebrow="Produce listings"
        title="Listing moderation"
        description="Approve new produce listings before buyers can see them, pause anything that needs a second look and return listings that need changes with clear feedback."
      />
      {pending > 0 && (
        <p className="mb-4 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-[13px] leading-relaxed text-amber-700 dark:text-amber-300">
          {pending} listing{pending === 1 ? ' is' : 's are'} waiting for review. Buyers cannot see pending listings until they are approved.
        </p>
      )}
      <ListingModerator listings={listings} />
    </div>
  )
}
