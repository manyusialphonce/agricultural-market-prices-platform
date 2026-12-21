import { PageHeader } from '@/components/marketplace/page-header'
import { OrdersView } from '@/components/marketplace/deal-views'
import { formatTZS } from '@/lib/format'
import { getAllOrders } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Orders' }

export default async function AdminOrdersPage() {
  await requireRole('administrator')
  const orders = await getAllOrders()
  const completed = orders.filter((item) => item.status === 'completed')
  const inProgress = orders.filter((item) => ['accepted', 'confirmed'].includes(item.status))
  const completedValue = completed.reduce((sum, item) => sum + item.total, 0)

  return (
    <div>
      <PageHeader
        eyebrow="Marketplace monitoring"
        title="Order monitoring"
        description="Follow every order from acceptance through to completion. Each order keeps a timestamped history of who confirmed, completed or cancelled it."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Orders in progress</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{inProgress.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Completed orders</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{completed.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Completed value</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">
            {formatTZS(completedValue, { compact: true })}
          </p>
        </div>
      </div>
      <OrdersView role="admin" orders={orders} />
    </div>
  )
}
