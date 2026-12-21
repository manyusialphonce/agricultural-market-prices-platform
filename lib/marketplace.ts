import { and, desc, eq, inArray, ne, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  favorite,
  listing,
  listingImage,
  message,
  notification,
  order,
  orderEvent,
  purchaseRequest,
  recentlyViewed,
  user as userTable,
} from '@/lib/db/schema'
import { getCommodity, getRegion } from '@/lib/data'

const iso = (value: Date | string | null | undefined) =>
  value ? new Date(value).toISOString() : null

export function threadKeyFor(a: string, b: string) {
  return [a, b].sort().join('|')
}

/* ------------------------------------------------------------------ */
/* Listings                                                            */
/* ------------------------------------------------------------------ */

export type ListingSummary = {
  id: string
  title: string
  description: string
  commodityId: string
  commodityName: string
  farmerId: string
  farmerName: string
  farmerVerified: boolean
  farmerPhone: string
  farmerRegionId: string | null
  quantity: number
  unit: string
  pricePerUnit: number
  minOrderQty: number
  regionId: string
  regionName: string
  district: string
  location: string | null
  status: string
  rejectionReason: string | null
  views: number
  createdAt: string
  updatedAt: string
  images: string[]
  coverImage: string
}

async function imagesFor(listingIds: string[]) {
  if (listingIds.length === 0) return new Map<string, string[]>()
  const rows = await db
    .select()
    .from(listingImage)
    .where(inArray(listingImage.listingId, listingIds))
    .orderBy(listingImage.sort, listingImage.createdAt)
  const map = new Map<string, string[]>()
  for (const row of rows) {
    const list = map.get(row.listingId) ?? []
    list.push(row.url)
    map.set(row.listingId, list)
  }
  return map
}

type ListingJoinRow = {
  listing: typeof listing.$inferSelect
  farmerName: string
  farmerVerified: boolean
  farmerPhone: string
  farmerRegionId: string | null
}

async function decorateListings(rows: ListingJoinRow[]): Promise<ListingSummary[]> {
  const imageMap = await imagesFor(rows.map((row) => row.listing.id))
  return rows.map(({ listing: item, ...farmer }) => {
    const commodity = getCommodity(item.commodityId)
    const images = imageMap.get(item.id) ?? []
    const fallback = commodity?.image ?? '/images/crop-maize.png'
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      commodityId: item.commodityId,
      commodityName: commodity?.name ?? item.commodityId,
      farmerId: item.farmerId,
      farmerName: farmer.farmerName,
      farmerVerified: farmer.farmerVerified,
      farmerPhone: farmer.farmerPhone,
      farmerRegionId: farmer.farmerRegionId,
      quantity: item.quantity,
      unit: item.unit,
      pricePerUnit: item.pricePerUnit,
      minOrderQty: item.minOrderQty,
      regionId: item.regionId,
      regionName: getRegion(item.regionId)?.name ?? item.regionId,
      district: item.district,
      location: item.location,
      status: item.status,
      rejectionReason: item.rejectionReason,
      views: item.views,
      createdAt: iso(item.createdAt)!,
      updatedAt: iso(item.updatedAt)!,
      images: images.length > 0 ? images : [fallback],
      coverImage: images[0] ?? fallback,
    }
  })
}

const listingSelection = {
  listing,
  farmerName: userTable.name,
  farmerVerified: userTable.verified,
  farmerPhone: userTable.phone,
  farmerRegionId: userTable.regionId,
}

export async function getActiveListings(): Promise<ListingSummary[]> {
  const rows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .where(and(eq(listing.status, 'active'), eq(userTable.disabled, false)))
    .orderBy(desc(listing.createdAt))
  return decorateListings(rows)
}

export async function getListingById(id: string): Promise<ListingSummary | null> {
  const rows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .where(eq(listing.id, id))
    .limit(1)
  if (rows.length === 0) return null
  const [decorated] = await decorateListings(rows)
  return decorated
}

export async function getFarmerListings(farmerId: string): Promise<ListingSummary[]> {
  const rows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .where(eq(listing.farmerId, farmerId))
    .orderBy(desc(listing.createdAt))
  return decorateListings(rows)
}

export async function getAllListingsForAdmin(): Promise<ListingSummary[]> {
  const rows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .orderBy(desc(listing.createdAt))
  return decorateListings(rows)
}

export async function getListingRequestCounts(farmerId: string) {
  const rows = await db
    .select({ listingId: purchaseRequest.listingId, status: purchaseRequest.status })
    .from(purchaseRequest)
    .where(eq(purchaseRequest.farmerId, farmerId))
  const map = new Map<string, number>()
  for (const row of rows) {
    if (row.status !== 'pending' && row.status !== 'countered') continue
    map.set(row.listingId, (map.get(row.listingId) ?? 0) + 1)
  }
  return map
}

/* ------------------------------------------------------------------ */
/* Purchase requests                                                   */
/* ------------------------------------------------------------------ */

export type RequestRow = {
  id: string
  reference: string
  listingId: string
  listingTitle: string
  listingImage: string
  buyerId: string
  buyerName: string
  buyerPhone: string
  farmerId: string
  farmerName: string
  farmerPhone: string
  commodityId: string
  commodityName: string
  quantity: number
  unit: string
  offeredPrice: number
  deliveryMethod: string
  deliveryNote: string | null
  message: string | null
  status: string
  counterPrice: number | null
  counterQuantity: number | null
  counterNote: string | null
  counteredBy: string | null
  respondedAt: string | null
  createdAt: string
  updatedAt: string
  orderId: string | null
  orderReference: string | null
}

async function mapRequests(rows: (typeof purchaseRequest.$inferSelect)[]): Promise<RequestRow[]> {
  if (rows.length === 0) return []
  const userIds = Array.from(new Set(rows.flatMap((row) => [row.buyerId, row.farmerId])))
  const listingIds = Array.from(new Set(rows.map((row) => row.listingId)))
  const requestIds = rows.map((row) => row.id)

  const [users, listings, images, orders] = await Promise.all([
    db
      .select({ id: userTable.id, name: userTable.name, phone: userTable.phone })
      .from(userTable)
      .where(inArray(userTable.id, userIds)),
    db
      .select({ id: listing.id, title: listing.title, commodityId: listing.commodityId })
      .from(listing)
      .where(inArray(listing.id, listingIds)),
    imagesFor(listingIds),
    db
      .select({ id: order.id, reference: order.reference, requestId: order.requestId })
      .from(order)
      .where(inArray(order.requestId, requestIds)),
  ])

  const userMap = new Map(users.map((row) => [row.id, row]))
  const listingMap = new Map(listings.map((row) => [row.id, row]))
  const orderMap = new Map(orders.filter((row) => row.requestId).map((row) => [row.requestId!, row]))

  return rows.map((row) => {
    const buyer = userMap.get(row.buyerId)
    const farmer = userMap.get(row.farmerId)
    const listingRow = listingMap.get(row.listingId)
    const commodity = getCommodity(row.commodityId)
    const orderRow = orderMap.get(row.id)
    return {
      id: row.id,
      reference: row.reference,
      listingId: row.listingId,
      listingTitle: listingRow?.title ?? commodity?.name ?? 'Produce listing',
      listingImage: images.get(row.listingId)?.[0] ?? commodity?.image ?? '/images/crop-maize.png',
      buyerId: row.buyerId,
      buyerName: buyer?.name ?? 'Buyer',
      buyerPhone: buyer?.phone ?? '',
      farmerId: row.farmerId,
      farmerName: farmer?.name ?? 'Farmer',
      farmerPhone: farmer?.phone ?? '',
      commodityId: row.commodityId,
      commodityName: commodity?.name ?? row.commodityId,
      quantity: row.quantity,
      unit: row.unit,
      offeredPrice: row.offeredPrice,
      deliveryMethod: row.deliveryMethod,
      deliveryNote: row.deliveryNote,
      message: row.message,
      status: row.status,
      counterPrice: row.counterPrice,
      counterQuantity: row.counterQuantity,
      counterNote: row.counterNote,
      counteredBy: row.counteredBy,
      respondedAt: iso(row.respondedAt),
      createdAt: iso(row.createdAt)!,
      updatedAt: iso(row.updatedAt)!,
      orderId: orderRow?.id ?? null,
      orderReference: orderRow?.reference ?? null,
    }
  })
}

export async function getRequestsForBuyer(buyerId: string) {
  const rows = await db
    .select()
    .from(purchaseRequest)
    .where(eq(purchaseRequest.buyerId, buyerId))
    .orderBy(desc(purchaseRequest.createdAt))
  return mapRequests(rows)
}

export async function getRequestsForFarmer(farmerId: string) {
  const rows = await db
    .select()
    .from(purchaseRequest)
    .where(eq(purchaseRequest.farmerId, farmerId))
    .orderBy(desc(purchaseRequest.createdAt))
  return mapRequests(rows)
}

export async function getAllRequests() {
  const rows = await db.select().from(purchaseRequest).orderBy(desc(purchaseRequest.createdAt))
  return mapRequests(rows)
}

export async function getRequestById(id: string) {
  const rows = await db.select().from(purchaseRequest).where(eq(purchaseRequest.id, id)).limit(1)
  const [mapped] = await mapRequests(rows)
  return mapped ?? null
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export type OrderEventRow = {
  id: string
  status: string
  title: string
  note: string | null
  actorRole: string | null
  createdAt: string
}

export type OrderRow = {
  id: string
  reference: string
  requestId: string | null
  listingId: string | null
  listingTitle: string
  listingImage: string
  buyerId: string
  buyerName: string
  buyerPhone: string
  farmerId: string
  farmerName: string
  farmerPhone: string
  commodityId: string
  commodityName: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
  deliveryMethod: string
  deliveryNote: string | null
  status: string
  createdAt: string
  updatedAt: string
  completedAt: string | null
  events: OrderEventRow[]
}

async function mapOrders(rows: (typeof order.$inferSelect)[]): Promise<OrderRow[]> {
  if (rows.length === 0) return []
  const userIds = Array.from(new Set(rows.flatMap((row) => [row.buyerId, row.farmerId])))
  const listingIds = Array.from(new Set(rows.map((row) => row.listingId).filter((id): id is string => Boolean(id))))
  const orderIds = rows.map((row) => row.id)

  const [users, listings, images, events] = await Promise.all([
    db
      .select({ id: userTable.id, name: userTable.name, phone: userTable.phone })
      .from(userTable)
      .where(inArray(userTable.id, userIds)),
    listingIds.length
      ? db
          .select({ id: listing.id, title: listing.title })
          .from(listing)
          .where(inArray(listing.id, listingIds))
      : Promise.resolve([] as { id: string; title: string }[]),
    imagesFor(listingIds),
    orderIds.length
      ? db.select().from(orderEvent).where(inArray(orderEvent.orderId, orderIds)).orderBy(orderEvent.createdAt)
      : Promise.resolve([] as (typeof orderEvent.$inferSelect)[]),
  ])

  const userMap = new Map(users.map((row) => [row.id, row]))
  const listingMap = new Map(listings.map((row) => [row.id, row]))
  const eventMap = new Map<string, OrderEventRow[]>()
  for (const event of events) {
    const list = eventMap.get(event.orderId) ?? []
    list.push({
      id: event.id,
      status: event.status,
      title: event.title,
      note: event.note,
      actorRole: event.actorRole,
      createdAt: iso(event.createdAt)!,
    })
    eventMap.set(event.orderId, list)
  }

  return rows.map((row) => {
    const buyer = userMap.get(row.buyerId)
    const farmer = userMap.get(row.farmerId)
    const commodity = getCommodity(row.commodityId)
    return {
      id: row.id,
      reference: row.reference,
      requestId: row.requestId,
      listingId: row.listingId,
      listingTitle: (row.listingId && listingMap.get(row.listingId)?.title) || commodity?.name || 'Produce order',
      listingImage: (row.listingId && images.get(row.listingId)?.[0]) || commodity?.image || '/images/crop-maize.png',
      buyerId: row.buyerId,
      buyerName: buyer?.name ?? 'Buyer',
      buyerPhone: buyer?.phone ?? '',
      farmerId: row.farmerId,
      farmerName: farmer?.name ?? 'Farmer',
      farmerPhone: farmer?.phone ?? '',
      commodityId: row.commodityId,
      commodityName: commodity?.name ?? row.commodityId,
      quantity: row.quantity,
      unit: row.unit,
      unitPrice: row.unitPrice,
      total: row.total,
      deliveryMethod: row.deliveryMethod,
      deliveryNote: row.deliveryNote,
      status: row.status,
      createdAt: iso(row.createdAt)!,
      updatedAt: iso(row.updatedAt)!,
      completedAt: iso(row.completedAt),
      events: eventMap.get(row.id) ?? [],
    }
  })
}

export async function getOrdersForUser(userId: string): Promise<OrderRow[]> {
  const rows = await db
    .select()
    .from(order)
    .where(or(eq(order.buyerId, userId), eq(order.farmerId, userId)))
    .orderBy(desc(order.createdAt))
  return mapOrders(rows)
}

export async function getOrdersForBuyer(buyerId: string): Promise<OrderRow[]> {
  const rows = await db
    .select()
    .from(order)
    .where(eq(order.buyerId, buyerId))
    .orderBy(desc(order.createdAt))
  return mapOrders(rows)
}

export async function getOrdersForFarmer(farmerId: string): Promise<OrderRow[]> {
  const rows = await db
    .select()
    .from(order)
    .where(eq(order.farmerId, farmerId))
    .orderBy(desc(order.createdAt))
  return mapOrders(rows)
}

export async function getAllOrders(): Promise<OrderRow[]> {
  const rows = await db.select().from(order).orderBy(desc(order.createdAt))
  return mapOrders(rows)
}

export async function getOrderById(id: string) {
  const rows = await db.select().from(order).where(eq(order.id, id)).limit(1)
  const [mapped] = await mapOrders(rows)
  return mapped ?? null
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

export type ConversationRow = {
  threadKey: string
  counterpartId: string
  counterpartName: string
  counterpartRole: string
  listingId: string | null
  listingTitle: string | null
  lastBody: string
  lastAt: string
  unreadCount: number
}

export type MessageRow = {
  id: string
  senderId: string
  body: string
  createdAt: string
  mine: boolean
}

export async function getConversations(userId: string): Promise<ConversationRow[]> {
  const rows = await db
    .select()
    .from(message)
    .where(or(eq(message.senderId, userId), eq(message.recipientId, userId)))
    .orderBy(desc(message.createdAt))

  const threads = new Map<string, ConversationRow>()
  for (const row of rows) {
    const existing = threads.get(row.threadKey)
    const counterpartId = row.senderId === userId ? row.recipientId : row.senderId
    if (!existing) {
      threads.set(row.threadKey, {
        threadKey: row.threadKey,
        counterpartId,
        counterpartName: '',
        counterpartRole: row.senderId === userId ? row.recipientId : row.senderId,
        listingId: row.listingId,
        listingTitle: null,
        lastBody: row.body,
        lastAt: iso(row.createdAt)!,
        unreadCount: row.recipientId === userId && !row.readAt ? 1 : 0,
      })
    } else if (row.recipientId === userId && !row.readAt) {
      existing.unreadCount += 1
    }
  }

  const list = Array.from(threads.values())
  if (list.length === 0) return []

  const [users, listings] = await Promise.all([
    db
      .select({ id: userTable.id, name: userTable.name, role: userTable.role })
      .from(userTable)
      .where(inArray(userTable.id, Array.from(new Set(list.map((item) => item.counterpartId))))),
    db
      .select({ id: listing.id, title: listing.title })
      .from(listing)
      .where(
        inArray(
          listing.id,
          Array.from(new Set(list.map((item) => item.listingId).filter((id): id is string => Boolean(id))))
        )
      ),
  ])

  const userMap = new Map(users.map((row) => [row.id, row]))
  const listingMap = new Map(listings.map((row) => [row.id, row]))

  return list
    .map((item) => {
      const counterpart = userMap.get(item.counterpartId)
      return {
        ...item,
        counterpartName: counterpart?.name ?? 'ShambaPulse user',
        counterpartRole: counterpart?.role ?? 'farmer',
        listingTitle: item.listingId ? (listingMap.get(item.listingId)?.title ?? null) : null,
      }
    })
    .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
}

export async function getThreadMessages(userId: string, counterpartId: string): Promise<MessageRow[]> {
  const key = threadKeyFor(userId, counterpartId)
  const rows = await db
    .select()
    .from(message)
    .where(eq(message.threadKey, key))
    .orderBy(message.createdAt)
  return rows.map((row) => ({
    id: row.id,
    senderId: row.senderId,
    body: row.body,
    createdAt: iso(row.createdAt)!,
    mine: row.senderId === userId,
  }))
}

/* ------------------------------------------------------------------ */
/* Favorites, recently viewed, notifications                           */
/* ------------------------------------------------------------------ */

export async function getFavoriteListings(userId: string): Promise<ListingSummary[]> {
  const favRows = await db
    .select({ listingId: favorite.listingId })
    .from(favorite)
    .where(eq(favorite.userId, userId))
    .orderBy(desc(favorite.createdAt))
  if (favRows.length === 0) return []

  const rows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .where(
      inArray(
        listing.id,
        favRows.map((row) => row.listingId)
      )
    )
  const decorated = await decorateListings(rows)
  const order = new Map(favRows.map((row, index) => [row.listingId, index]))
  return decorated.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
}

export async function getFavoriteIds(userId: string): Promise<string[]> {
  const rows = await db.select({ listingId: favorite.listingId }).from(favorite).where(eq(favorite.userId, userId))
  return rows.map((row) => row.listingId)
}

export async function getRecentlyViewed(userId: string, limit = 6): Promise<ListingSummary[]> {
  const rows = await db
    .select({ listingId: recentlyViewed.listingId })
    .from(recentlyViewed)
    .where(eq(recentlyViewed.userId, userId))
    .orderBy(desc(recentlyViewed.viewedAt))
    .limit(limit)
  if (rows.length === 0) return []

  const listingRows = await db
    .select(listingSelection)
    .from(listing)
    .innerJoin(userTable, eq(listing.farmerId, userTable.id))
    .where(
      and(
        inArray(
          listing.id,
          rows.map((row) => row.listingId)
        ),
        ne(listing.status, 'removed')
      )
    )
  const decorated = await decorateListings(listingRows)
  const order = new Map(rows.map((row, index) => [row.listingId, index]))
  return decorated.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
}

export type NotificationRow = {
  id: string
  kind: string
  title: string
  body: string
  href: string | null
  read: boolean
  createdAt: string
}

export async function getNotifications(userId: string, limit = 40): Promise<NotificationRow[]> {
  const rows = await db
    .select()
    .from(notification)
    .where(eq(notification.userId, userId))
    .orderBy(desc(notification.createdAt))
    .limit(limit)
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    href: row.href,
    read: row.read,
    createdAt: iso(row.createdAt)!,
  }))
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notification)
    .where(and(eq(notification.userId, userId), eq(notification.read, false)))
  return row?.count ?? 0
}

/* ------------------------------------------------------------------ */
/* Admin analytics                                                     */
/* ------------------------------------------------------------------ */

export type AdminMarketplaceStats = {
  totalListings: number
  activeListings: number
  pendingListings: number
  rejectedListings: number
  farmers: number
  buyers: number
  administrators: number
  disabledUsers: number
  unverifiedFarmers: number
  totalRequests: number
  openRequests: number
  negotiatingRequests: number
  totalOrders: number
  completedOrders: number
  orderValue: number
  openReports: number
}

export async function getAdminMarketplaceStats(): Promise<AdminMarketplaceStats> {
  const [l, u, r, o, rep] = await Promise.all([
    db
      .select({
        status: listing.status,
        count: sql<number>`count(*)::int`,
      })
      .from(listing)
      .groupBy(listing.status),
    db
      .select({
        role: userTable.role,
        disabled: userTable.disabled,
        verified: userTable.verified,
        count: sql<number>`count(*)::int`,
      })
      .from(userTable)
      .groupBy(userTable.role, userTable.disabled, userTable.verified),
    db
      .select({ status: purchaseRequest.status, count: sql<number>`count(*)::int` })
      .from(purchaseRequest)
      .groupBy(purchaseRequest.status),
    db
      .select({ status: order.status, count: sql<number>`count(*)::int`, value: sql<number>`coalesce(sum(total), 0)::float8` })
      .from(order)
      .groupBy(order.status),
    db.execute(sql`select count(*)::int as count from moderation_report where status in ('open','reviewing')`),
  ])

  const listingCount = (status: string) => l.find((row) => row.status === status)?.count ?? 0
  const userCount = (role: string, opts?: { disabled?: boolean; verified?: boolean }) =>
    u
      .filter(
        (row) =>
          row.role === role &&
          (opts?.disabled === undefined || row.disabled === opts.disabled) &&
          (opts?.verified === undefined || row.verified === opts.verified)
      )
      .reduce((sum, row) => sum + row.count, 0)
  const requestCount = (status: string) => r.find((row) => row.status === status)?.count ?? 0
  const openReportsRows = ((rep as unknown as { rows?: { count: number }[] }).rows ?? [])

  return {
    totalListings: l.reduce((sum, row) => sum + row.count, 0),
    activeListings: listingCount('active'),
    pendingListings: listingCount('pending'),
    rejectedListings: listingCount('rejected'),
    farmers: userCount('farmer'),
    buyers: userCount('buyer'),
    administrators: userCount('administrator'),
    disabledUsers: u.filter((row) => row.disabled).reduce((sum, row) => sum + row.count, 0),
    unverifiedFarmers: userCount('farmer', { verified: false }),
    totalRequests: r.reduce((sum, row) => sum + row.count, 0),
    openRequests: requestCount('pending'),
    negotiatingRequests: requestCount('countered'),
    totalOrders: o.reduce((sum, row) => sum + row.count, 0),
    completedOrders: o.find((row) => row.status === 'completed')?.count ?? 0,
    orderValue: o.reduce((sum, row) => sum + Number(row.value ?? 0), 0),
    openReports: Number(openReportsRows[0]?.count ?? 0),
  }
}
