import { PageHeader } from '@/components/marketplace/page-header'
import { OrdersView } from '@/components/marketplace/deal-views'
import { getOrdersForBuyer } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Orders' }

export default async function BuyerOrdersPage() {
  const user = await requireRole('buyer')
  const orders = await getOrdersForBuyer(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Orders"
        title="Your orders"
        description="Confirm accepted orders, follow each delivery milestone and keep a record of completed purchases. Farmers mark orders completed once produce is handed over."
      />
      <OrdersView role="buyer" orders={orders} />
    </div>
  )
}
