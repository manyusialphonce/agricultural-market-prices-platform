import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ListingForm } from '@/components/marketplace/listing-form'
import { PageHeader } from '@/components/marketplace/page-header'
import { getListingById } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Edit listing' }

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole('farmer')
  const { id } = await params
  const listing = await getListingById(id)
  if (!listing || listing.farmerId !== user.id) notFound()

  return (
    <div>
      <Link
        href="/farmer/listings"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to my listings
      </Link>
      <PageHeader
        eyebrow="Edit listing"
        title={listing.title}
        description="Saving changes sends the listing back to the review queue. It stays hidden from buyers until an administrator approves it again."
      />
      <ListingForm
        initial={{
          id: listing.id,
          commodityId: listing.commodityId,
          title: listing.title,
          description: listing.description,
          quantity: listing.quantity,
          unit: listing.unit,
          pricePerUnit: listing.pricePerUnit,
          minOrderQty: listing.minOrderQty,
          regionId: listing.regionId,
          district: listing.district,
          location: listing.location,
          images: listing.images,
        }}
      />
    </div>
  )
}
