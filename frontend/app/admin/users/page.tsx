import { desc, sql } from 'drizzle-orm'
import { PageHeader } from '@/components/marketplace/page-header'
import { UsersManager, type AdminUserRow } from '@/components/admin/users-manager'
import { db } from '@/lib/db'
import { listing, order, user as userTable } from '@/lib/db/schema'
import { getRegion } from '@/lib/data'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Users' }

export default async function AdminUsersPage() {
  await requireRole('administrator')

  const [users, listingCounts, orderCounts] = await Promise.all([
    db.select().from(userTable).orderBy(desc(userTable.createdAt)),
    db
      .select({ farmerId: listing.farmerId, count: sql<number>`count(*)::int` })
      .from(listing)
      .groupBy(listing.farmerId),
    db
      .select({ buyerId: order.buyerId, count: sql<number>`count(*)::int` })
      .from(order)
      .groupBy(order.buyerId),
  ])

  const listingMap = new Map(listingCounts.map((row) => [row.farmerId, row.count]))
  const orderMap = new Map(orderCounts.map((row) => [row.buyerId, row.count]))

  const rows: AdminUserRow[] = users.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    regionName: row.regionId ? (getRegion(row.regionId)?.name ?? row.regionId) : '',
    district: row.district ?? '',
    verified: row.verified,
    disabled: row.disabled,
    createdAt: row.createdAt.toISOString(),
    listings: listingMap.get(row.id) ?? 0,
    orders: orderMap.get(row.id) ?? 0,
  }))

  const farmers = rows.filter((row) => row.role === 'farmer').length
  const buyers = rows.filter((row) => row.role === 'buyer').length
  const disabled = rows.filter((row) => row.disabled).length

  return (
    <div>
      <PageHeader
        eyebrow="User management"
        title="Farmers & buyers"
        description="Verify accounts, review activity and disable accounts that break marketplace rules. Disabling an account signs the user out immediately."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Registered farmers</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{farmers}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Registered buyers</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{buyers}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[12.5px] text-muted-foreground">Disabled accounts</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{disabled}</p>
        </div>
      </div>
      <UsersManager users={rows} />
    </div>
  )
}
