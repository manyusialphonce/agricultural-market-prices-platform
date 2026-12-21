import { AppShell } from '@/components/app-shell'
import { getRegion } from '@/lib/data'
import { getFarmerBadges } from '@/lib/badges'
import { getUnreadNotificationCount } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export default async function FarmerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole('farmer')
  const [unreadCount, badges] = await Promise.all([getUnreadNotificationCount(user.id), getFarmerBadges(user.id)])
  const region = user.regionId ? getRegion(user.regionId) : undefined
  const location = [user.district, region?.name].filter(Boolean).join(', ')

  return (
    <AppShell
      portal="farmer"
      unreadCount={unreadCount}
      badges={badges}
      user={{
        name: user.name,
        role: `Farmer${location ? ` · ${location}` : ''}`,
        email: user.email,
      }}
    >
      {children}
    </AppShell>
  )
}
