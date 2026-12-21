import { PageHeader } from '@/components/marketplace/page-header'
import { MessagingView } from '@/components/marketplace/messaging-view'
import { getConversations } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Messages' }

export default async function BuyerMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>
}) {
  const user = await requireRole('buyer')
  const [{ with: withId }, conversations] = await Promise.all([searchParams, getConversations(user.id)])

  return (
    <div>
      <PageHeader
        eyebrow="Messages"
        title="Farmer conversations"
        description="Discuss quality, packaging, collection and delivery with farmers. Conversations stay linked to the listing you asked about."
      />
      <MessagingView conversations={conversations} initialCounterpartId={withId} />
    </div>
  )
}
