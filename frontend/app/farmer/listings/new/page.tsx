import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ListingForm } from '@/components/marketplace/listing-form'
import { PageHeader } from '@/components/marketplace/page-header'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Create listing' }

export default async function NewListingPage() {
  await requireRole('farmer')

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
        eyebrow="New listing"
        title="List your produce"
        description="Describe what is available, set your price and add photos. Buyers will be able to send you purchase requests once an administrator approves the listing."
      />
      <ListingForm />
    </div>
  )
}
