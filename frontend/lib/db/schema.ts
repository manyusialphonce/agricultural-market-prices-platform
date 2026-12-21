import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

/* ------------------------------------------------------------------ */
/* Authentication (Better Auth core)                                   */
/* ------------------------------------------------------------------ */

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: text('role').notNull().default('farmer'),
    phone: text('phone').notNull(),
    regionId: text('region_id'),
    district: text('district'),
    crops: text('crops').notNull().default('[]'),
    disabled: boolean('disabled').notNull().default(false),
    verified: boolean('verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('user_email_unique').on(table.email),
    uniqueIndex('user_phone_unique').on(table.phone),
  ]
)

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: false }).notNull(),
    token: text('token').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('session_token_unique').on(table.token), index('session_user_id_idx').on(table.userId)]
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: false }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: false }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('account_user_id_idx').on(table.userId)]
)

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: false }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
})

/* ------------------------------------------------------------------ */
/* Marketplace                                                         */
/* ------------------------------------------------------------------ */

export const listing = pgTable(
  'listing',
  {
    id: text('id').primaryKey(),
    farmerId: text('farmer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    commodityId: text('commodity_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').notNull(),
    pricePerUnit: doublePrecision('price_per_unit').notNull(),
    minOrderQty: doublePrecision('min_order_qty').notNull().default(1),
    regionId: text('region_id').notNull(),
    district: text('district').notNull(),
    location: text('location'),
    status: text('status').notNull().default('pending'),
    rejectionReason: text('rejection_reason'),
    views: integer('views').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('listing_status_idx').on(table.status), index('listing_farmer_idx').on(table.farmerId)]
)

export const listingImage = pgTable(
  'listing_image',
  {
    id: text('id').primaryKey(),
    listingId: text('listing_id')
      .notNull()
      .references(() => listing.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    sort: integer('sort').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('listing_image_listing_idx').on(table.listingId)]
)

export const purchaseRequest = pgTable(
  'purchase_request',
  {
    id: text('id').primaryKey(),
    reference: text('reference').notNull(),
    listingId: text('listing_id')
      .notNull()
      .references(() => listing.id, { onDelete: 'cascade' }),
    buyerId: text('buyer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    farmerId: text('farmer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    commodityId: text('commodity_id').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').notNull(),
    offeredPrice: doublePrecision('offered_price').notNull(),
    deliveryMethod: text('delivery_method').notNull().default('collection'),
    deliveryNote: text('delivery_note'),
    message: text('message'),
    status: text('status').notNull().default('pending'),
    counterPrice: doublePrecision('counter_price'),
    counterQuantity: doublePrecision('counter_quantity'),
    counterNote: text('counter_note'),
    counteredBy: text('countered_by'),
    respondedAt: timestamp('responded_at', { withTimezone: false }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('purchase_request_reference_unique').on(table.reference),
    index('purchase_request_buyer_idx').on(table.buyerId),
    index('purchase_request_farmer_idx').on(table.farmerId),
  ]
)

export const order = pgTable(
  'order',
  {
    id: text('id').primaryKey(),
    reference: text('reference').notNull(),
    requestId: text('request_id'),
    listingId: text('listing_id'),
    buyerId: text('buyer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    farmerId: text('farmer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    commodityId: text('commodity_id').notNull(),
    quantity: doublePrecision('quantity').notNull(),
    unit: text('unit').notNull(),
    unitPrice: doublePrecision('unit_price').notNull(),
    total: doublePrecision('total').notNull(),
    deliveryMethod: text('delivery_method').notNull().default('collection'),
    deliveryNote: text('delivery_note'),
    status: text('status').notNull().default('accepted'),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: false }),
  },
  (table) => [
    uniqueIndex('order_reference_unique').on(table.reference),
    index('order_buyer_idx').on(table.buyerId),
    index('order_farmer_idx').on(table.farmerId),
  ]
)

export const orderEvent = pgTable(
  'order_event',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => order.id, { onDelete: 'cascade' }),
    status: text('status').notNull(),
    title: text('title').notNull(),
    note: text('note'),
    actorRole: text('actor_role'),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('order_event_order_idx').on(table.orderId)]
)

export const message = pgTable(
  'message',
  {
    id: text('id').primaryKey(),
    threadKey: text('thread_key').notNull(),
    listingId: text('listing_id'),
    senderId: text('sender_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recipientId: text('recipient_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    senderRole: text('sender_role').notNull(),
    body: text('body').notNull(),
    readAt: timestamp('read_at', { withTimezone: false }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('message_thread_idx').on(table.threadKey), index('message_recipient_idx').on(table.recipientId)]
)

export const favorite = pgTable(
  'favorite',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    listingId: text('listing_id')
      .notNull()
      .references(() => listing.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.listingId] })]
)

export const recentlyViewed = pgTable(
  'recently_viewed',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    listingId: text('listing_id')
      .notNull()
      .references(() => listing.id, { onDelete: 'cascade' }),
    viewedAt: timestamp('viewed_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.listingId] })]
)

export const notification = pgTable(
  'notification',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull().default('marketplace'),
    title: text('title').notNull(),
    body: text('body').notNull(),
    href: text('href'),
    read: boolean('read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (table) => [index('notification_user_idx').on(table.userId)]
)

export const moderationReport = pgTable('moderation_report', {
  id: text('id').primaryKey(),
  reporterId: text('reporter_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  listingId: text('listing_id'),
  subject: text('subject').notNull(),
  reason: text('reason').notNull(),
  details: text('details'),
  status: text('status').notNull().default('open'),
  resolutionNote: text('resolution_note'),
  createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
})
