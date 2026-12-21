import { PageHeader } from '@/components/marketplace/page-header'
import { NotificationList } from '@/components/marketplace/notification-list'
import { getNotifications } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Notifications' }

export default async function BuyerNotificationsPage() {
  const user = await requireRole('buyer')
  const notifications = await getNotifications(user.id)

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Your updates"
        description="Counter-offers, order updates, messages and account notices — all in one place."
      />
      <NotificationList notifications={notifications} />
    </div>
  )
}
