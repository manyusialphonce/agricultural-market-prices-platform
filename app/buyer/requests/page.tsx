import { PageHeader } from '@/components/marketplace/page-header'
import { RequestsView } from '@/components/marketplace/deal-views'
import { getRequestsForBuyer } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Purchase requests' }

export default async function BuyerRequestsPage() {
  const user = await requireRole('buyer')
  const requests = await getRequestsForBuyer(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Purchase requests"
        title="Your purchase requests"
        description="Track every offer you have sent, answer farmer counter-offers and withdraw requests you no longer need. Accepted requests become orders automatically."
      />
      <RequestsView role="buyer" requests={requests} />
    </div>
  )
}
