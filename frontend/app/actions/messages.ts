'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { message } from '@/lib/db/schema'
import { getThreadMessages, threadKeyFor, type MessageRow } from '@/lib/marketplace'
import { getSessionUser } from '@/lib/session'

export async function loadThreadMessages(
  counterpartId: string
): Promise<{ ok: true; messages: MessageRow[] } | { ok: false; error: string }> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }

  const messages = await getThreadMessages(user.id, counterpartId)

  await db
    .update(message)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(message.threadKey, threadKeyFor(user.id, counterpartId)),
        eq(message.recipientId, user.id),
        isNull(message.readAt)
      )
    )

  return { ok: true, messages }
}
