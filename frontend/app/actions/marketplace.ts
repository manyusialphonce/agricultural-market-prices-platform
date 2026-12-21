'use server'

import { randomBytes, randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { and, eq, inArray, isNull, ne, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  favorite,
  listing,
  listingImage,
  message,
  moderationReport,
  notification,
  order,
  orderEvent,
  purchaseRequest,
  recentlyViewed,
  session as sessionTable,
  user as userTable,
} from '@/lib/db/schema'
import { COMMODITIES, REGIONS, getCommodity } from '@/lib/data'
import { getSessionUser } from '@/lib/session'
import { threadKeyFor } from '@/lib/marketplace'

export type Result<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

const UNITS = [
  'kg',
  '25 kg bag',
  '50 kg bag',
  '60 kg bag',
  '90 kg bag',
  '100 kg bag',
  '20 kg crate',
  'crate',
  'bucket',
  'litre',
  'piece',
]
const COMMODITY_IDS = new Set(COMMODITIES.map((commodity) => commodity.id))
const IMAGE_DATA_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/
const STOCK_IMAGE_RE = /^\/images\/[a-z0-9-]+\.png$/
const MAX_IMAGE_CHARS = 700_000
const MAX_IMAGES = 4

function reference(prefix: string) {
  const code = randomBytes(3).toString('hex').toUpperCase()
  return `${prefix}-${code}`
}

async function notify(input: { userId: string; kind: string; title: string; body: string; href?: string }) {
  await db.insert(notification).values({
    id: randomUUID(),
    userId: input.userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
  })
}

function refreshMarketplace() {
  revalidatePath('/farmer/listings')
  revalidatePath('/farmer/requests')
  revalidatePath('/farmer/orders')
  revalidatePath('/farmer/dashboard')
  revalidatePath('/buyer/marketplace')
  revalidatePath('/buyer/requests')
  revalidatePath('/buyer/orders')
  revalidatePath('/buyer/dashboard')
  revalidatePath('/admin/listings')
  revalidatePath('/admin/requests')
  revalidatePath('/admin/orders')
}

function cleanImages(images: unknown): { images: string[] } | { error: string } {
  if (images === undefined || images === null) return { images: [] }
  if (!Array.isArray(images)) return { error: 'Product photos could not be read.' }
  if (images.length > MAX_IMAGES) return { error: `Add up to ${MAX_IMAGES} product photos.` }
  const cleaned: string[] = []
  for (const image of images) {
    if (typeof image !== 'string') return { error: 'Product photos could not be read.' }
    if (STOCK_IMAGE_RE.test(image)) {
      cleaned.push(image)
      continue
    }
    if (!IMAGE_DATA_RE.test(image) || image.length > MAX_IMAGE_CHARS) {
      return { error: 'Each photo must be a PNG, JPG or WebP image under 500 KB.' }
    }
    cleaned.push(image)
  }
  return { images: cleaned }
}

/* ------------------------------------------------------------------ */
/* Farmer listings                                                     */
/* ------------------------------------------------------------------ */

export type ListingInput = {
  commodityId: string
  title: string
  description: string
  quantity: number
  unit: string
  pricePerUnit: number
  minOrderQty: number
  regionId: string
  district: string
  location: string
  images: string[]
}

function validateListing(input: ListingInput) {
  const fieldErrors: Record<string, string> = {}
  const commodity = COMMODITIES.find((item) => item.id === input.commodityId)
  const region = REGIONS.find((item) => item.id === input.regionId)
  const title = (input.title ?? '').trim()
  const description = (input.description ?? '').trim()
  const quantity = Number(input.quantity)
  const pricePerUnit = Number(input.pricePerUnit)
  const minOrderQty = Number(input.minOrderQty)

  if (!commodity) fieldErrors.commodityId = 'Choose the commodity you are listing.'
  if (title.length < 5 || title.length > 90) fieldErrors.title = 'Use a title of 5–90 characters.'
  if (description.length < 20 || description.length > 1500)
    fieldErrors.description = 'Describe the produce in 20–1500 characters.'
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000)
    fieldErrors.quantity = 'Enter the quantity available (greater than zero).'
  if (!UNITS.includes(input.unit)) fieldErrors.unit = 'Choose a unit.'
  if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0 || pricePerUnit > 100_000_000)
    fieldErrors.pricePerUnit = 'Enter a price per unit greater than zero.'
  if (!Number.isFinite(minOrderQty) || minOrderQty <= 0) fieldErrors.minOrderQty = 'Enter a minimum order quantity.'
  else if (Number.isFinite(quantity) && minOrderQty > quantity)
    fieldErrors.minOrderQty = 'The minimum order cannot exceed the available quantity.'
  if (!region) fieldErrors.regionId = 'Select the region where the produce is located.'
  else if (!region.districts.includes(input.district)) fieldErrors.district = 'Select the district.'
  if ((input.location ?? '').trim().length > 120) fieldErrors.location = 'Keep the location under 120 characters.'

  return { fieldErrors, commodity, title, description, quantity, pricePerUnit, minOrderQty }
}

export async function createListing(input: ListingInput): Promise<Result<{ id: string }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'farmer') return { ok: false, error: 'Only farmer accounts can create produce listings.' }

  const { fieldErrors, title, description, quantity, pricePerUnit, minOrderQty } = validateListing(input)
  const cleaned = cleanImages(input.images)
  if ('error' in cleaned) return { ok: false, error: cleaned.error }
  if (cleaned.images.length === 0) fieldErrors.images = 'Add at least one product photo.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  const id = randomUUID()
  await db.insert(listing).values({
    id,
    farmerId: user.id,
    commodityId: input.commodityId,
    title,
    description,
    quantity,
    unit: input.unit,
    pricePerUnit,
    minOrderQty,
    regionId: input.regionId,
    district: input.district,
    location: (input.location ?? '').trim() || null,
    status: 'pending',
  })

  if (cleaned.images.length > 0) {
    await db.insert(listingImage).values(
      cleaned.images.map((url, index) => ({
        id: randomUUID(),
        listingId: id,
        url,
        sort: index,
      }))
    )
  }

  await notify({
    userId: user.id,
    kind: 'listing',
    title: 'Listing submitted for review',
    body: `"${title}" is awaiting administrator approval before it appears in the marketplace.`,
    href: '/farmer/listings',
  })

  refreshMarketplace()
  return { ok: true, data: { id } }
}

export async function updateListing(id: string, input: ListingInput): Promise<Result<{ id: string }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'farmer') return { ok: false, error: 'Only the listing farmer can edit this listing.' }

  const [existing] = await db.select().from(listing).where(eq(listing.id, id)).limit(1)
  if (!existing) return { ok: false, error: 'Listing not found.' }
  if (existing.farmerId !== user.id) return { ok: false, error: 'You can only edit your own listings.' }

  const { fieldErrors, title, description, quantity, pricePerUnit, minOrderQty } = validateListing(input)
  const cleaned = cleanImages(input.images)
  if ('error' in cleaned) return { ok: false, error: cleaned.error }
  if (cleaned.images.length === 0) fieldErrors.images = 'Add at least one product photo.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  await db
    .update(listing)
    .set({
      commodityId: input.commodityId,
      title,
      description,
      quantity,
      unit: input.unit,
      pricePerUnit,
      minOrderQty,
      regionId: input.regionId,
      district: input.district,
      location: (input.location ?? '').trim() || null,
      status: 'pending',
      rejectionReason: null,
      updatedAt: new Date(),
    })
    .where(eq(listing.id, id))

  await db.delete(listingImage).where(eq(listingImage.listingId, id))
  if (cleaned.images.length > 0) {
    await db.insert(listingImage).values(
      cleaned.images.map((url, index) => ({
        id: randomUUID(),
        listingId: id,
        url,
        sort: index,
      }))
    )
  }

  await notify({
    userId: user.id,
    kind: 'listing',
    title: 'Listing updated and resubmitted',
    body: `"${title}" was sent back to the review queue after your edits.`,
    href: '/farmer/listings',
  })

  refreshMarketplace()
  revalidatePath(`/buyer/marketplace/${id}`)
  return { ok: true, data: { id } }
}

export async function setListingStatus(
  id: string,
  status: 'active' | 'paused' | 'sold_out'
): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'farmer') return { ok: false, error: 'Only the listing farmer can change availability.' }
  if (!['active', 'paused', 'sold_out'].includes(status)) return { ok: false, error: 'Unsupported listing status.' }

  const [existing] = await db.select().from(listing).where(eq(listing.id, id)).limit(1)
  if (!existing) return { ok: false, error: 'Listing not found.' }
  if (existing.farmerId !== user.id) return { ok: false, error: 'You can only manage your own listings.' }
  if (existing.status === 'pending' || existing.status === 'rejected' || existing.status === 'removed') {
    return { ok: false, error: 'This listing is still with the review team and cannot be published yet.' }
  }

  await db.update(listing).set({ status, updatedAt: new Date() }).where(eq(listing.id, id))
  refreshMarketplace()
  revalidatePath(`/buyer/marketplace/${id}`)
  return { ok: true }
}

export async function deleteListing(id: string): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'farmer') return { ok: false, error: 'Only the listing farmer can delete a listing.' }

  const [existing] = await db.select().from(listing).where(eq(listing.id, id)).limit(1)
  if (!existing) return { ok: false, error: 'Listing not found.' }
  if (existing.farmerId !== user.id) return { ok: false, error: 'You can only delete your own listings.' }

  const [linked] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(purchaseRequest)
    .where(eq(purchaseRequest.listingId, id))
  if ((linked?.count ?? 0) > 0) {
    return {
      ok: false,
      error: 'This listing already has purchase requests. Pause it or mark it sold out instead.',
    }
  }

  await db.delete(listing).where(eq(listing.id, id))
  refreshMarketplace()
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Buyer purchase requests                                             */
/* ------------------------------------------------------------------ */

export async function submitPurchaseRequest(input: {
  listingId: string
  quantity: number
  offeredPrice: number
  deliveryMethod: string
  deliveryNote: string
  message: string
}): Promise<Result<{ id: string; reference: string }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer') return { ok: false, error: 'Only buyer accounts can send purchase requests.' }

  const [item] = await db.select().from(listing).where(eq(listing.id, input.listingId)).limit(1)
  if (!item || item.status !== 'active') {
    return { ok: false, error: 'This listing is no longer available for purchase requests.' }
  }
  if (item.farmerId === user.id) return { ok: false, error: 'You cannot request your own listing.' }

  const fieldErrors: Record<string, string> = {}
  const quantity = Number(input.quantity)
  const offeredPrice = Number(input.offeredPrice)
  if (!Number.isFinite(quantity) || quantity <= 0) fieldErrors.quantity = 'Enter the quantity you want to buy.'
  else if (quantity < item.minOrderQty)
    fieldErrors.quantity = `The farmer requires a minimum order of ${item.minOrderQty} ${item.unit}.`
  else if (quantity > item.quantity)
    fieldErrors.quantity = `Only ${item.quantity} ${item.unit} is currently available.`
  if (!Number.isFinite(offeredPrice) || offeredPrice <= 0 || offeredPrice > 100_000_000)
    fieldErrors.offeredPrice = 'Enter the price per unit you are offering.'
  if (!['collection', 'delivery'].includes(input.deliveryMethod))
    fieldErrors.deliveryMethod = 'Choose how the produce should be delivered.'
  if ((input.deliveryNote ?? '').length > 240) fieldErrors.deliveryNote = 'Keep delivery details under 240 characters.'
  if ((input.message ?? '').length > 600) fieldErrors.message = 'Keep your message under 600 characters.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  const id = randomUUID()
  const ref = reference('REQ')
  await db.insert(purchaseRequest).values({
    id,
    reference: ref,
    listingId: item.id,
    buyerId: user.id,
    farmerId: item.farmerId,
    commodityId: item.commodityId,
    quantity,
    unit: item.unit,
    offeredPrice,
    deliveryMethod: input.deliveryMethod,
    deliveryNote: (input.deliveryNote ?? '').trim() || null,
    message: (input.message ?? '').trim() || null,
    status: 'pending',
  })

  await notify({
    userId: item.farmerId,
    kind: 'request',
    title: `New purchase request for ${item.title}`,
    body: `${user.name} requested ${quantity} ${item.unit} at TZS ${Math.round(offeredPrice).toLocaleString('en-US')} per ${item.unit}.`,
    href: '/farmer/requests',
  })

  refreshMarketplace()
  return { ok: true, data: { id, reference: ref } }
}

async function createOrderForRequest(
  requestRow: typeof purchaseRequest.$inferSelect,
  agreed: { unitPrice: number; quantity: number },
  options: { createdNote: string; actorRole: string }
) {
  const orderId = randomUUID()
  const ref = reference('ORD')
  const total = agreed.unitPrice * agreed.quantity
  await db.insert(order).values({
    id: orderId,
    reference: ref,
    requestId: requestRow.id,
    listingId: requestRow.listingId,
    buyerId: requestRow.buyerId,
    farmerId: requestRow.farmerId,
    commodityId: requestRow.commodityId,
    quantity: agreed.quantity,
    unit: requestRow.unit,
    unitPrice: agreed.unitPrice,
    total,
    deliveryMethod: requestRow.deliveryMethod,
    deliveryNote: requestRow.deliveryNote,
    status: 'accepted',
  })
  await db.insert(orderEvent).values({
    id: randomUUID(),
    orderId,
    status: 'accepted',
    title: 'Order created',
    note: options.createdNote,
    actorRole: options.actorRole,
  })
  return { orderId, reference: ref }
}

export async function respondToRequest(input: {
  requestId: string
  action: 'accept' | 'reject' | 'counter'
  counterPrice?: number
  counterQuantity?: number
  counterNote?: string
}): Promise<Result<{ orderId?: string }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'farmer') return { ok: false, error: 'Only the farmer who owns the listing can respond.' }

  const [requestRow] = await db
    .select()
    .from(purchaseRequest)
    .where(eq(purchaseRequest.id, input.requestId))
    .limit(1)
  if (!requestRow) return { ok: false, error: 'Purchase request not found.' }
  if (requestRow.farmerId !== user.id) return { ok: false, error: 'This request belongs to another farmer.' }
  if (requestRow.status !== 'pending') {
    return { ok: false, error: 'This request has already been answered or cancelled by the buyer.' }
  }

  const now = new Date()

  if (input.action === 'accept') {
    const { orderId, reference: orderRef } = await createOrderForRequest(
      requestRow,
      { unitPrice: requestRow.offeredPrice, quantity: requestRow.quantity },
      {
        createdNote: `Farmer accepted the buyer's offer of TZS ${Math.round(requestRow.offeredPrice).toLocaleString('en-US')} per ${requestRow.unit}.`,
        actorRole: 'farmer',
      }
    )
    await db
      .update(purchaseRequest)
      .set({ status: 'accepted', respondedAt: now, updatedAt: now })
      .where(eq(purchaseRequest.id, requestRow.id))
    await notify({
      userId: requestRow.buyerId,
      kind: 'request',
      title: 'Your purchase request was accepted',
      body: `${user.name} accepted request ${requestRow.reference}. Order ${orderRef} is ready for you to confirm.`,
      href: '/buyer/orders',
    })
    refreshMarketplace()
    return { ok: true, data: { orderId } }
  }

  if (input.action === 'reject') {
    await db
      .update(purchaseRequest)
      .set({ status: 'rejected', respondedAt: now, updatedAt: now })
      .where(eq(purchaseRequest.id, requestRow.id))
    await notify({
      userId: requestRow.buyerId,
      kind: 'request',
      title: 'Your purchase request was declined',
      body: `${user.name} declined request ${requestRow.reference}. You can browse other listings.`,
      href: '/buyer/requests',
    })
    refreshMarketplace()
    return { ok: true, data: {} }
  }

  const counterPrice = Number(input.counterPrice)
  const counterQuantity = Number(input.counterQuantity ?? requestRow.quantity)
  const counterNote = (input.counterNote ?? '').trim()
  const fieldErrors: Record<string, string> = {}
  if (!Number.isFinite(counterPrice) || counterPrice <= 0 || counterPrice > 100_000_000)
    fieldErrors.counterPrice = 'Enter the price per unit you are asking for.'
  if (!Number.isFinite(counterQuantity) || counterQuantity <= 0)
    fieldErrors.counterQuantity = 'Enter the quantity you can supply.'
  if (counterNote.length > 300) fieldErrors.counterNote = 'Keep your note under 300 characters.'
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Please correct the highlighted fields.', fieldErrors }
  }

  await db
    .update(purchaseRequest)
    .set({
      status: 'countered',
      counterPrice,
      counterQuantity,
      counterNote: counterNote || null,
      counteredBy: 'farmer',
      updatedAt: now,
    })
    .where(eq(purchaseRequest.id, requestRow.id))
  await notify({
    userId: requestRow.buyerId,
    kind: 'request',
    title: 'The farmer sent a counter-offer',
    body: `${user.name} proposed TZS ${Math.round(counterPrice).toLocaleString('en-US')} per ${requestRow.unit} for request ${requestRow.reference}.`,
    href: '/buyer/requests',
  })
  refreshMarketplace()
  return { ok: true, data: {} }
}

export async function respondToCounter(input: {
  requestId: string
  action: 'accept' | 'reject'
}): Promise<Result<{ orderId?: string }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer') return { ok: false, error: 'Only the buyer can answer this counter-offer.' }

  const [requestRow] = await db
    .select()
    .from(purchaseRequest)
    .where(eq(purchaseRequest.id, input.requestId))
    .limit(1)
  if (!requestRow) return { ok: false, error: 'Purchase request not found.' }
  if (requestRow.buyerId !== user.id) return { ok: false, error: 'This request belongs to another buyer.' }
  if (requestRow.status !== 'countered' || requestRow.counteredBy !== 'farmer' || requestRow.counterPrice == null) {
    return { ok: false, error: 'There is no active counter-offer on this request.' }
  }

  const now = new Date()

  if (input.action === 'accept') {
    const unitPrice = requestRow.counterPrice
    const quantity = requestRow.counterQuantity ?? requestRow.quantity
    const { orderId, reference: orderRef } = await createOrderForRequest(
      requestRow,
      { unitPrice, quantity },
      {
        createdNote: `Buyer accepted the farmer's counter-offer of TZS ${Math.round(unitPrice).toLocaleString('en-US')} per ${requestRow.unit}.`,
        actorRole: 'buyer',
      }
    )
    await db
      .update(purchaseRequest)
      .set({ status: 'accepted', respondedAt: now, updatedAt: now })
      .where(eq(purchaseRequest.id, requestRow.id))
    await notify({
      userId: requestRow.farmerId,
      kind: 'request',
      title: 'Counter-offer accepted',
      body: `${user.name} accepted your counter-offer. Order ${orderRef} has been created.`,
      href: '/farmer/orders',
    })
    refreshMarketplace()
    return { ok: true, data: { orderId } }
  }

  await db
    .update(purchaseRequest)
    .set({ status: 'rejected', respondedAt: now, updatedAt: now })
    .where(eq(purchaseRequest.id, requestRow.id))
  await notify({
    userId: requestRow.farmerId,
    kind: 'request',
    title: 'Counter-offer declined',
    body: `${user.name} declined your counter-offer on request ${requestRow.reference}.`,
    href: '/farmer/requests',
  })
  refreshMarketplace()
  return { ok: true, data: {} }
}

export async function cancelRequest(requestId: string): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer') return { ok: false, error: 'Only the buyer can cancel a request.' }

  const [requestRow] = await db
    .select()
    .from(purchaseRequest)
    .where(eq(purchaseRequest.id, requestId))
    .limit(1)
  if (!requestRow) return { ok: false, error: 'Purchase request not found.' }
  if (requestRow.buyerId !== user.id) return { ok: false, error: 'This request belongs to another buyer.' }
  if (!['pending', 'countered'].includes(requestRow.status)) {
    return { ok: false, error: 'Only open requests can be cancelled.' }
  }

  const now = new Date()
  await db
    .update(purchaseRequest)
    .set({ status: 'cancelled', updatedAt: now })
    .where(eq(purchaseRequest.id, requestId))
  await notify({
    userId: requestRow.farmerId,
    kind: 'request',
    title: 'Purchase request withdrawn',
    body: `${user.name} cancelled request ${requestRow.reference}.`,
    href: '/farmer/requests',
  })
  refreshMarketplace()
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export async function updateOrderStatus(input: {
  orderId: string
  action: 'confirm' | 'complete' | 'cancel'
}): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer' && user.role !== 'farmer') {
    return { ok: false, error: 'Only the buyer or farmer on an order can update it.' }
  }

  const [orderRow] = await db.select().from(order).where(eq(order.id, input.orderId)).limit(1)
  if (!orderRow) return { ok: false, error: 'Order not found.' }
  const isBuyer = orderRow.buyerId === user.id
  const isFarmer = orderRow.farmerId === user.id
  if (!isBuyer && !isFarmer) return { ok: false, error: 'You are not part of this order.' }

  const now = new Date()
  const otherParty = isBuyer ? orderRow.farmerId : orderRow.buyerId

  if (input.action === 'confirm') {
    if (orderRow.status !== 'accepted') return { ok: false, error: 'Only newly accepted orders can be confirmed.' }
    await db.update(order).set({ status: 'confirmed', updatedAt: now }).where(eq(order.id, orderRow.id))
    await db.insert(orderEvent).values({
      id: randomUUID(),
      orderId: orderRow.id,
      status: 'confirmed',
      title: 'Order confirmed',
      note: `${user.name} confirmed the order terms.`,
      actorRole: user.role,
    })
    await notify({
      userId: otherParty,
      kind: 'order',
      title: `Order ${orderRow.reference} confirmed`,
      body: `${user.name} confirmed order ${orderRow.reference}.`,
      href: isBuyer ? '/farmer/orders' : '/buyer/orders',
    })
    refreshMarketplace()
    return { ok: true }
  }

  if (input.action === 'complete') {
    if (!isFarmer) return { ok: false, error: 'Only the farmer can mark an order as completed.' }
    if (orderRow.status !== 'confirmed') return { ok: false, error: 'Confirm the order before completing it.' }
    await db
      .update(order)
      .set({ status: 'completed', completedAt: now, updatedAt: now })
      .where(eq(order.id, orderRow.id))
    await db.insert(orderEvent).values({
      id: randomUUID(),
      orderId: orderRow.id,
      status: 'completed',
      title: 'Order completed',
      note: `${user.name} marked the produce as handed over.`,
      actorRole: 'farmer',
    })
    if (orderRow.listingId) {
      const [item] = await db.select().from(listing).where(eq(listing.id, orderRow.listingId)).limit(1)
      if (item) {
        const remaining = Math.max(item.quantity - orderRow.quantity, 0)
        await db
          .update(listing)
          .set({
            quantity: remaining,
            status: remaining <= 0 && item.status === 'active' ? 'sold_out' : item.status,
            updatedAt: now,
          })
          .where(eq(listing.id, item.id))
      }
    }
    await notify({
      userId: otherParty,
      kind: 'order',
      title: `Order ${orderRow.reference} completed`,
      body: `${user.name} marked order ${orderRow.reference} as completed.`,
      href: '/buyer/orders',
    })
    refreshMarketplace()
    return { ok: true }
  }

  if (!['accepted', 'confirmed'].includes(orderRow.status)) {
    return { ok: false, error: 'This order can no longer be cancelled.' }
  }
  await db.update(order).set({ status: 'cancelled', updatedAt: now }).where(eq(order.id, orderRow.id))
  await db.insert(orderEvent).values({
    id: randomUUID(),
    orderId: orderRow.id,
    status: 'cancelled',
    title: 'Order cancelled',
    note: `${user.name} cancelled the order before completion.`,
    actorRole: user.role,
  })
  await notify({
    userId: otherParty,
    kind: 'order',
    title: `Order ${orderRow.reference} was cancelled`,
    body: `${user.name} cancelled order ${orderRow.reference}.`,
    href: isBuyer ? '/farmer/orders' : '/buyer/orders',
  })
  refreshMarketplace()
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Favorites, views, messages, notifications, reports                  */
/* ------------------------------------------------------------------ */

export async function toggleFavorite(listingId: string): Promise<Result<{ favorite: boolean }>> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer') return { ok: false, error: 'Only buyer accounts can save favorites.' }

  const [item] = await db.select({ id: listing.id }).from(listing).where(eq(listing.id, listingId)).limit(1)
  if (!item) return { ok: false, error: 'Listing not found.' }

  const existing = await db
    .select()
    .from(favorite)
    .where(and(eq(favorite.userId, user.id), eq(favorite.listingId, listingId)))
    .limit(1)

  if (existing.length > 0) {
    await db.delete(favorite).where(and(eq(favorite.userId, user.id), eq(favorite.listingId, listingId)))
    revalidatePath('/buyer/favorites')
    revalidatePath(`/buyer/marketplace/${listingId}`)
    return { ok: true, data: { favorite: false } }
  }

  await db.insert(favorite).values({ userId: user.id, listingId })
  revalidatePath('/buyer/favorites')
  revalidatePath(`/buyer/marketplace/${listingId}`)
  return { ok: true, data: { favorite: true } }
}

export async function trackListingView(listingId: string): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: true }

  const [item] = await db
    .select({ id: listing.id, farmerId: listing.farmerId })
    .from(listing)
    .where(eq(listing.id, listingId))
    .limit(1)
  if (!item || item.farmerId === user.id) return { ok: true }

  await db.update(listing).set({ views: sql`${listing.views} + 1` }).where(eq(listing.id, listingId))

  if (user.role === 'buyer') {
    await db
      .insert(recentlyViewed)
      .values({ userId: user.id, listingId, viewedAt: new Date() })
      .onConflictDoUpdate({
        target: [recentlyViewed.userId, recentlyViewed.listingId],
        set: { viewedAt: new Date() },
      })
  }
  return { ok: true }
}

export async function sendMessage(input: {
  recipientId: string
  listingId?: string | null
  body: string
}): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer' && user.role !== 'farmer') {
    return { ok: false, error: 'Messaging is available to farmers and buyers.' }
  }
  if (input.recipientId === user.id) return { ok: false, error: 'You cannot message yourself.' }

  const body = (input.body ?? '').trim()
  if (body.length === 0) return { ok: false, error: 'Write a message first.' }
  if (body.length > 1000) return { ok: false, error: 'Keep messages under 1000 characters.' }

  const [recipient] = await db
    .select({ id: userTable.id, role: userTable.role, disabled: userTable.disabled })
    .from(userTable)
    .where(eq(userTable.id, input.recipientId))
    .limit(1)
  if (!recipient || recipient.disabled || !['farmer', 'buyer'].includes(recipient.role)) {
    return { ok: false, error: 'This ShambaPulse member is not available to message.' }
  }
  if (recipient.role === user.role) {
    return { ok: false, error: 'Messages connect buyers and farmers.' }
  }

  let listingId: string | null = null
  if (input.listingId) {
    const [item] = await db.select({ id: listing.id }).from(listing).where(eq(listing.id, input.listingId)).limit(1)
    listingId = item?.id ?? null
  }

  await db.insert(message).values({
    id: randomUUID(),
    threadKey: threadKeyFor(user.id, recipient.id),
    listingId,
    senderId: user.id,
    recipientId: recipient.id,
    senderRole: user.role,
    body,
  })

  await notify({
    userId: recipient.id,
    kind: 'message',
    title: `New message from ${user.name}`,
    body: body.length > 140 ? `${body.slice(0, 137)}…` : body,
    href: recipient.role === 'farmer' ? '/farmer/messages' : '/buyer/messages',
  })

  revalidatePath(user.role === 'buyer' ? '/buyer/messages' : '/farmer/messages')
  revalidatePath(recipient.role === 'buyer' ? '/buyer/messages' : '/farmer/messages')
  return { ok: true }
}

export async function markThreadRead(counterpartId: string): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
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
  return { ok: true }
}

export async function markNotificationRead(id: string): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  await db
    .update(notification)
    .set({ read: true })
    .where(and(eq(notification.id, id), eq(notification.userId, user.id)))
  revalidatePath('/farmer/notifications')
  revalidatePath('/buyer/notifications')
  return { ok: true }
}

export async function markAllNotificationsRead(): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  await db
    .update(notification)
    .set({ read: true })
    .where(and(eq(notification.userId, user.id), eq(notification.read, false)))
  revalidatePath('/farmer/notifications')
  revalidatePath('/buyer/notifications')
  return { ok: true }
}

export async function reportListing(input: {
  listingId: string
  reason: string
  details: string
}): Promise<Result> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' }
  if (user.role !== 'buyer' && user.role !== 'farmer') {
    return { ok: false, error: 'Only marketplace members can report a listing.' }
  }
  const REASONS = ['Misleading description', 'Suspicious pricing', 'Prohibited or unsafe produce', 'Fake or duplicate listing', 'Other']
  if (!REASONS.includes(input.reason)) return { ok: false, error: 'Choose a reason for the report.' }
  const details = (input.details ?? '').trim()
  if (details.length > 600) return { ok: false, error: 'Keep details under 600 characters.' }

  const [item] = await db.select().from(listing).where(eq(listing.id, input.listingId)).limit(1)
  if (!item) return { ok: false, error: 'Listing not found.' }
  if (item.farmerId === user.id) return { ok: false, error: 'You cannot report your own listing.' }

  await db.insert(moderationReport).values({
    id: randomUUID(),
    reporterId: user.id,
    listingId: item.id,
    subject: item.title,
    reason: input.reason,
    details: details || null,
  })

  revalidatePath('/admin/moderation')
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Administrator actions                                               */
/* ------------------------------------------------------------------ */

async function requireAdmin() {
  const user = await getSessionUser()
  if (!user || user.role !== 'administrator') return null
  return user
}

export async function adminSetListingStatus(input: {
  listingId: string
  action: 'approve' | 'reject' | 'pause' | 'remove'
  reason?: string
}): Promise<Result> {
  const admin = await requireAdmin()
  if (!admin) return { ok: false, error: 'Administrator access is required for this action.' }

  const [item] = await db.select().from(listing).where(eq(listing.id, input.listingId)).limit(1)
  if (!item) return { ok: false, error: 'Listing not found.' }

  const reason = (input.reason ?? '').trim()
  if ((input.action === 'reject' || input.action === 'remove') && reason.length < 4) {
    return { ok: false, error: 'Add a short reason so the farmer understands the decision.' }
  }

  const nextStatus =
    input.action === 'approve' ? 'active' : input.action === 'pause' ? 'paused' : input.action === 'remove' ? 'removed' : 'rejected'

  await db
    .update(listing)
    .set({
      status: nextStatus,
      rejectionReason: nextStatus === 'active' ? null : reason || item.rejectionReason || null,
      updatedAt: new Date(),
    })
    .where(eq(listing.id, item.id))

  const copy: Record<typeof input.action, { title: string; body: string }> = {
    approve: {
      title: 'Your listing is now live',
      body: `"${item.title}" was approved and is visible in the marketplace.`,
    },
    reject: {
      title: 'Your listing needs changes',
      body: `"${item.title}" was not approved. Reason: ${reason}`,
    },
    pause: {
      title: 'Your listing was paused by an administrator',
      body: `"${item.title}" is hidden from buyers. Reason: ${reason || 'Compliance review'}`,
    },
    remove: {
      title: 'Your listing was removed',
      body: `"${item.title}" was removed from the marketplace. Reason: ${reason}`,
    },
  }

  await notify({
    userId: item.farmerId,
    kind: 'listing',
    title: copy[input.action].title,
    body: copy[input.action].body,
    href: '/farmer/listings',
  })

  refreshMarketplace()
  revalidatePath(`/buyer/marketplace/${item.id}`)
  return { ok: true }
}

export async function adminSetUserDisabled(input: {
  userId: string
  disabled: boolean
  reason?: string
}): Promise<Result> {
  const admin = await requireAdmin()
  if (!admin) return { ok: false, error: 'Administrator access is required for this action.' }
  if (input.userId === admin.id) return { ok: false, error: 'You cannot disable your own administrator account.' }

  const [target] = await db.select().from(userTable).where(eq(userTable.id, input.userId)).limit(1)
  if (!target) return { ok: false, error: 'User not found.' }
  if (target.role === 'administrator') return { ok: false, error: 'Administrator accounts cannot be disabled here.' }

  await db
    .update(userTable)
    .set({ disabled: input.disabled, updatedAt: new Date() })
    .where(eq(userTable.id, input.userId))

  if (input.disabled) {
    // Revoke every active session immediately so the account is locked out.
    await db.delete(sessionTable).where(eq(sessionTable.userId, input.userId))
  }

  await notify({
    userId: input.userId,
    kind: 'account',
    title: input.disabled ? 'Your account has been disabled' : 'Your account has been reinstated',
    body: input.disabled
      ? `An administrator disabled your account.${input.reason ? ` Reason: ${input.reason}` : ''} Contact support for help.`
      : 'An administrator reinstated your account. You can sign in again.',
    href: '/login',
  })

  revalidatePath('/admin/users')
  return { ok: true }
}

export async function adminSetUserVerified(input: { userId: string; verified: boolean }): Promise<Result> {
  const admin = await requireAdmin()
  if (!admin) return { ok: false, error: 'Administrator access is required for this action.' }

  const [target] = await db.select().from(userTable).where(eq(userTable.id, input.userId)).limit(1)
  if (!target) return { ok: false, error: 'User not found.' }
  if (target.role === 'administrator') return { ok: false, error: 'Administrator accounts are not verified here.' }

  await db
    .update(userTable)
    .set({ verified: input.verified, updatedAt: new Date() })
    .where(eq(userTable.id, input.userId))

  await notify({
    userId: input.userId,
    kind: 'account',
    title: input.verified ? 'Your account is now verified' : 'Your verification was removed',
    body: input.verified
      ? 'Verified farmers show a trust badge on their listings.'
      : 'An administrator removed the verified badge from your account.',
    href: input.userId === admin.id ? '/admin/users' : target.role === 'farmer' ? '/farmer/profile' : '/buyer/profile',
  })

  revalidatePath('/admin/users')
  refreshMarketplace()
  return { ok: true }
}

export async function adminResolveReport(input: {
  reportId: string
  status: 'reviewing' | 'resolved' | 'dismissed'
  note?: string
}): Promise<Result> {
  const admin = await requireAdmin()
  if (!admin) return { ok: false, error: 'Administrator access is required for this action.' }
  if (!['reviewing', 'resolved', 'dismissed'].includes(input.status)) {
    return { ok: false, error: 'Unsupported report status.' }
  }

  const [report] = await db.select().from(moderationReport).where(eq(moderationReport.id, input.reportId)).limit(1)
  if (!report) return { ok: false, error: 'Report not found.' }

  await db
    .update(moderationReport)
    .set({
      status: input.status,
      resolutionNote: (input.note ?? '').trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(moderationReport.id, input.reportId))

  if (input.status === 'resolved' || input.status === 'dismissed') {
    await notify({
      userId: report.reporterId,
      kind: 'moderation',
      title: `Your report was ${input.status}`,
      body:
        input.status === 'resolved'
          ? `Thank you — the ShambaPulse team acted on your report about "${report.subject}".`
          : `The ShambaPulse team reviewed your report about "${report.subject}" and found no breach of policy.`,
      href: '/buyer/marketplace',
    })
  }

  revalidatePath('/admin/moderation')
  return { ok: true }
}


