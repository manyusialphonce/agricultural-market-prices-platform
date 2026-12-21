import { AppShell } from '@/components/app-shell'
import { getPendingRecords } from '@/lib/data'
import { getAdminBadges } from '@/lib/badges'
import { requireRole } from '@/lib/session'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole('administrator')
  const pendingCount = getPendingRecords().length
  const badges = await getAdminBadges()

  return (
    <AppShell
      portal="admin"
      pendingVerifications={pendingCount}
      badges={badges}
      user={{
        name: user.name,
        role: 'Platform Administrator',
        email: user.email,
      }}
    >
      {children}
    </AppShell>
  )
}
