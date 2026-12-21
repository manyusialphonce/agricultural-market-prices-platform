import { AppShell } from '@/components/app-shell'
import { getPendingRecords } from '@/lib/data'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pendingCount = getPendingRecords().length

  return (
    <AppShell
      portal="admin"
      pendingVerifications={pendingCount}
      user={{
        name: 'Grace Mushi',
        role: 'Market Data Administrator',
        email: 'grace.mushi@shambapulse.co.tz',
      }}
    >
      {children}
    </AppShell>
  )
}
