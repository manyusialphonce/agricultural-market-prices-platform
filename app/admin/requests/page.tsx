import { PageHeader } from '@/components/marketplace/page-header'
import { RequestsView } from '@/components/marketplace/deal-views'
import { getAllRequests } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Purchase requests' }

export default async function AdminRequestsPage() {
  await requireRole('administrator')
  const requests = await getAllRequests()
  const open = requests.filter((item) => ['pending', 'countered'].includes(item.status)).length

  return (
    <div>
      <PageHeader
        eyebrow="Marketplace monitoring"
        title="Purchase requests"
        description="Read-only oversight of buyer requests and farmer responses across the marketplace. Open negotiations are highlighted so support can step in when a deal stalls."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Total requests</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{requests.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Open negotiations</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{open}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Accepted this period</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">
            {requests.filter((item) => item.status === 'accepted').length}
          </p>
        </div>
      </div>
      <RequestsView role="admin" requests={requests} />
    </div>
  )
}
