import { PageHeader } from '@/components/marketplace/page-header'
import { RequestsView } from '@/components/marketplace/deal-views'
import { getRequestsForFarmer } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Purchase requests' }

export default async function FarmerRequestsPage() {
  const user = await requireRole('farmer')
  const requests = await getRequestsForFarmer(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Purchase requests"
        title="Buyer requests for your produce"
        description="Accept an offer to create an order immediately, decline it, or send a counter-offer with your own price and quantity."
      />
      <RequestsView role="farmer" requests={requests} />
    </div>
  )
}
