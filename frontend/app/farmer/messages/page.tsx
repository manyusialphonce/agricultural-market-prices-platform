import { PageHeader } from '@/components/marketplace/page-header'
import { MessagingView } from '@/components/marketplace/messaging-view'
import { getConversations } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Messages' }

export default async function FarmerMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>
}) {
  const user = await requireRole('farmer')
  const [{ with: withId }, conversations] = await Promise.all([searchParams, getConversations(user.id)])

  return (
    <div>
      <PageHeader
        eyebrow="Messages"
        title="Buyer conversations"
        description="Answer questions about quality, packaging and collection. Buyers see your reply here and in their inbox."
      />
      <MessagingView conversations={conversations} initialCounterpartId={withId} />
    </div>
  )
}
