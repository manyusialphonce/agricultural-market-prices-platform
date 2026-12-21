import { PageHeader } from '@/components/marketplace/page-header'
import { OrdersView } from '@/components/marketplace/deal-views'
import { getOrdersForFarmer } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Orders' }

export default async function FarmerOrdersPage() {
  const user = await requireRole('farmer')
  const orders = await getOrdersForFarmer(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Orders"
        title="Your produce orders"
        description="Confirm agreed orders, hand over the produce and mark orders completed. Completed orders reduce the quantity on the matching listing automatically."
      />
      <OrdersView role="farmer" orders={orders} />
    </div>
  )
}
