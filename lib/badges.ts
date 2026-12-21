import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { listing, message, moderationReport, order, purchaseRequest } from '@/lib/db/schema'

async function countMessagesUnread(userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(message)
    .where(and(eq(message.recipientId, userId), isNull(message.readAt)))
  return row?.count ?? 0
}

export async function getFarmerBadges(userId: string): Promise<Record<string, number>> {
  const [requestRows, orderRows, unread] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(purchaseRequest)
      .where(and(eq(purchaseRequest.farmerId, userId), inArray(purchaseRequest.status, ['pending', 'countered']))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(order)
      .where(and(eq(order.farmerId, userId), inArray(order.status, ['accepted', 'confirmed']))),
    countMessagesUnread(userId),
  ])
  return {
    '/farmer/requests': requestRows[0]?.count ?? 0,
    '/farmer/orders': orderRows[0]?.count ?? 0,
    '/farmer/messages': unread,
  }
}

export async function getBuyerBadges(userId: string): Promise<Record<string, number>> {
  const [requestRows, orderRows, unread] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(purchaseRequest)
      .where(and(eq(purchaseRequest.buyerId, userId), inArray(purchaseRequest.status, ['pending', 'countered']))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(order)
      .where(and(eq(order.buyerId, userId), inArray(order.status, ['accepted', 'confirmed']))),
    countMessagesUnread(userId),
  ])
  return {
    '/buyer/requests': requestRows[0]?.count ?? 0,
    '/buyer/orders': orderRows[0]?.count ?? 0,
    '/buyer/messages': unread,
  }
}

export async function getAdminBadges(): Promise<Record<string, number>> {
  const [pendingListings, openReports, openOrders] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(listing)
      .where(eq(listing.status, 'pending')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(moderationReport)
      .where(or(eq(moderationReport.status, 'open'), eq(moderationReport.status, 'reviewing'))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(order)
      .where(inArray(order.status, ['accepted', 'confirmed'])),
  ])
  return {
    '/admin/listings': pendingListings[0]?.count ?? 0,
    '/admin/moderation': openReports[0]?.count ?? 0,
    '/admin/orders': openOrders[0]?.count ?? 0,
  }
}
