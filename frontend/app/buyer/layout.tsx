import { AppShell } from '@/components/app-shell'
import { getRegion } from '@/lib/data'
import { getBuyerBadges } from '@/lib/badges'
import { getUnreadNotificationCount } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole('buyer')
  const [unreadCount, badges] = await Promise.all([getUnreadNotificationCount(user.id), getBuyerBadges(user.id)])
  const region = user.regionId ? getRegion(user.regionId) : undefined
  const location = [user.district, region?.name].filter(Boolean).join(', ')

  return (
    <AppShell
      portal="buyer"
      unreadCount={unreadCount}
      badges={badges}
      user={{
        name: user.name,
        role: `Buyer${location ? ` · ${location}` : ''}`,
        email: user.email,
      }}
    >
      {children}
    </AppShell>
  )
}
