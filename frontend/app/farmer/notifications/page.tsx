import { PageHeader } from '@/components/marketplace/page-header'
import { NotificationList } from '@/components/marketplace/notification-list'
import { getNotifications } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Notifications' }

export default async function FarmerNotificationsPage() {
  const user = await requireRole('farmer')
  const notifications = await getNotifications(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Your updates"
        description="Buyer requests, order milestones, listing reviews and messages — all in one place."
      />
      <NotificationList notifications={notifications} />
    </div>
  )
}
