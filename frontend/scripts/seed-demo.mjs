/**
 * Seeds the marketplace with demo farmers, buyers, listings, requests and orders.
 * Safe to re-run: exits early when an administrator account already exists.
 *
 * Usage: node scripts/seed-demo.mjs
 */
import { randomUUID as id } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashPassword } from 'better-auth/crypto'
import { Pool } from 'pg'

const here = dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  if (process.env.DATABASE_URL) return
  const raw = readFileSync(resolve(here, '../.env.development.local'), 'utf8')
  for (const line of raw.split('\n')) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    if (!process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
  }
}

loadEnv()

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })

const DEMO_PASSWORD = 'ShambaPulse2026'
const passwordHash = await hashPassword(DEMO_PASSWORD)

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600_000)
const daysAgo = (days) => new Date(Date.now() - days * 86400_000)

async function insertUser(client, u) {
  await client.query(
    `insert into "user" (id, name, email, email_verified, role, phone, region_id, district, crops, disabled, verified, created_at, updated_at)
     values ($1,$2,$3,true,$4,$5,$6,$7,$8,false,$9,$10,$11)`,
    [u.id, u.name, u.email, u.role, u.phone, u.regionId, u.district, JSON.stringify(u.crops), u.verified, u.createdAt, u.createdAt]
  )
  await client.query(
    `insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at)
     values ($1,$2,'credential',$3,$4,$5,$5)`,
    [id(), u.id, u.id, passwordHash, u.createdAt]
  )
}

async function insertListing(client, l) {
  await client.query(
    `insert into listing (id, farmer_id, commodity_id, title, description, quantity, unit, price_per_unit, min_order_qty, region_id, district, location, status, rejection_reason, views, created_at, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$16)`,
    [
      l.id, l.farmerId, l.commodityId, l.title, l.description, l.quantity, l.unit, l.pricePerUnit,
      l.minOrderQty, l.regionId, l.district, l.location, l.status, l.rejectionReason ?? null, l.views ?? 0, l.createdAt,
    ]
  )
  for (const [index, url] of l.images.entries()) {
    await client.query(
      `insert into listing_image (id, listing_id, url, sort, created_at) values ($1,$2,$3,$4,$5)`,
      [id(), l.id, url, index, l.createdAt]
    )
  }
}

async function notify(client, input) {
  await client.query(
    `insert into notification (id, user_id, kind, title, body, href, read, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id(), input.userId, input.kind, input.title, input.body, input.href ?? null, input.read ?? false, input.createdAt ?? new Date()]
  )
}

async function main() {
  const existing = await pool.query(`select id from "user" where role = 'administrator' limit 1`)
  if (existing.rows.length > 0) {
    console.log('Seed skipped: an administrator account already exists.')
    return
  }

  const client = await pool.connect()
  try {
    await client.query('begin')

    const admin = {
      id: id(), name: 'Grace Mushi', email: 'grace@shambapulse.co.tz', role: 'administrator',
      phone: '+255754100100', regionId: 'dar-es-salaam', district: 'Ilala', crops: [], verified: true, createdAt: daysAgo(120),
    }
    const amina = {
      id: id(), name: 'Amina Mwakyusa', email: 'amina@shambapulse.co.tz', role: 'farmer',
      phone: '+255754218640', regionId: 'iringa', district: 'Mufindi', crops: ['maize', 'beans', 'sunflower'], verified: true, createdAt: daysAgo(95),
    }
    const joseph = {
      id: id(), name: 'Joseph Mtei', email: 'joseph@shambapulse.co.tz', role: 'farmer',
      phone: '+255762114509', regionId: 'mbeya', district: 'Mbarali', crops: ['rice', 'maize', 'coffee'], verified: true, createdAt: daysAgo(60),
    }
    const neema = {
      id: id(), name: 'Neema Kimaro', email: 'neema@shambapulse.co.tz', role: 'farmer',
      phone: '+255787330211', regionId: 'arusha', district: 'Monduli', crops: ['tomatoes', 'onions'], verified: false, createdAt: daysAgo(12),
    }
    const daniel = {
      id: id(), name: 'Daniel Kessy', email: 'daniel@shambapulse.co.tz', role: 'buyer',
      phone: '+255715900321', regionId: 'dar-es-salaam', district: 'Kinondoni', crops: ['maize', 'beans', 'rice'], verified: true, createdAt: daysAgo(40),
    }
    const fatuma = {
      id: id(), name: 'Fatuma Salum', email: 'fatuma@shambapulse.co.tz', role: 'buyer',
      phone: '+255784556120', regionId: 'morogoro', district: 'Morogoro Urban', crops: ['tomatoes', 'onions', 'maize'], verified: false, createdAt: daysAgo(18),
    }

    for (const u of [admin, amina, joseph, neema, daniel, fatuma]) await insertUser(client, u)

    const listings = [
      {
        id: id(), farmerId: amina.id, commodityId: 'maize', title: 'Premium white maize — Mufindi',
        description: 'Sun-dried white maize from the Mufindi highlands, hand-cleaned and double-sorted. Moisture around 12.5%. Packed in new 90 kg bags and ready for collection at our village store.',
        quantity: 420, unit: '90 kg bag', pricePerUnit: 64500, minOrderQty: 10, regionId: 'iringa', district: 'Mufindi',
        location: 'Mufindi Farmers Store, Kiyowela', status: 'active', views: 46, createdAt: daysAgo(6),
        images: ['/images/crop-maize.png', '/images/hero-market.png'],
      },
      {
        id: id(), farmerId: amina.id, commodityId: 'beans', title: 'Red kidney beans — Iringa highlands',
        description: 'Grade A red kidney beans threshed this season and stored in sealed bags. Uniform grain size with less than 2% foreign matter. Ideal for wholesalers and agro-processors.',
        quantity: 85, unit: '100 kg bag', pricePerUnit: 172000, minOrderQty: 5, regionId: 'iringa', district: 'Mufindi',
        location: 'Kiyowela trading centre', status: 'active', views: 31, createdAt: daysAgo(11),
        images: ['/images/crop-beans.png'],
      },
      {
        id: id(), farmerId: joseph.id, commodityId: 'rice', title: 'Mbeya aromatic rice — new harvest',
        description: 'Fragrant Mbeya rice from Mbarali irrigated fields, milled this month. Low broken-grain content and packed in clean 25 kg bags. Suitable for retail shops and restaurants.',
        quantity: 140, unit: '25 kg bag', pricePerUnit: 72000, minOrderQty: 8, regionId: 'mbeya', district: 'Mbarali',
        location: 'Rujewa mill yard', status: 'active', views: 58, createdAt: daysAgo(4),
        images: ['/images/crop-rice.png'],
      },
      {
        id: id(), farmerId: joseph.id, commodityId: 'maize', title: 'Yellow maize — Mbarali farms',
        description: 'Yellow maize harvested last month, dried on raised racks. Good for animal feed millers and traders looking for bulk supply from the Southern Highlands.',
        quantity: 300, unit: '90 kg bag', pricePerUnit: 58500, minOrderQty: 20, regionId: 'mbeya', district: 'Mbarali',
        location: 'Rujewa', status: 'pending', views: 0, createdAt: hoursAgo(9),
        images: ['/images/crop-maize.png'],
      },
      {
        id: id(), farmerId: joseph.id, commodityId: 'coffee', title: 'Arabica parchment coffee — Mbeya',
        description: 'Fully washed arabica parchment from smallholder plots around Mbeya. Dried on raised beds to 11% moisture and packed in 60 kg bags for export-ready buyers.',
        quantity: 64, unit: '60 kg bag', pricePerUnit: 405000, minOrderQty: 4, regionId: 'mbeya', district: 'Mbeya District',
        location: 'Mbeya coffee curing station', status: 'active', views: 22, createdAt: daysAgo(8),
        images: ['/images/crop-coffee.png'],
      },
      {
        id: id(), farmerId: neema.id, commodityId: 'tomatoes', title: 'Fresh tomatoes — Monduli greenhouses',
        description: 'Firm greenhouse tomatoes picked to order each morning. Graded by size and packed in ventilated crates that hold 20 kg. Collection from the farm gate or delivery to Arusha.',
        quantity: 60, unit: '20 kg crate', pricePerUnit: 52000, minOrderQty: 5, regionId: 'arusha', district: 'Monduli',
        location: 'Monduli Juu greenhouse cluster', status: 'active', views: 39, createdAt: daysAgo(2),
        images: ['/images/crop-tomatoes.png'],
      },
      {
        id: id(), farmerId: neema.id, commodityId: 'onions', title: 'Red onions — Monduli harvest',
        description: 'Well-cured red onions with tight skins for good shelf life. Sorted into 25 kg bags and stored in a ventilated shed. Price is per bag for orders of five bags or more.',
        quantity: 72, unit: '25 kg bag', pricePerUnit: 61000, minOrderQty: 5, regionId: 'arusha', district: 'Monduli',
        location: 'Monduli Juu', status: 'active', views: 17, createdAt: daysAgo(5),
        images: ['/images/crop-onions.png'],
      },
      {
        id: id(), farmerId: amina.id, commodityId: 'sunflower', title: 'Sunflower seed — Chamwino delivery',
        description: 'Sunflower seed sourced from partner farmers in Chamwino, dried and bagged in 100 kg lots. Suitable for oil pressing.',
        quantity: 70, unit: '100 kg bag', pricePerUnit: 148000, minOrderQty: 2, regionId: 'dodoma', district: 'Chamwino',
        location: 'Chamwino collection point', status: 'rejected', views: 0, createdAt: daysAgo(3),
        rejectionReason: 'Photos do not show the produce described. Upload current photos of the sunflower seed bags before resubmitting.',
        images: ['/images/crop-sunflower.png'],
      },
      {
        id: id(), farmerId: neema.id, commodityId: 'sesame', title: 'White sesame seed — Singida lot',
        description: 'Clean white sesame seed from the Singida plains, threshed and winnowed. This lot has been sold to a processor but more is expected next week.',
        quantity: 0, unit: '100 kg bag', pricePerUnit: 214000, minOrderQty: 1, regionId: 'singida', district: 'Manyoni',
        location: 'Manyoni', status: 'sold_out', views: 12, createdAt: daysAgo(20),
        images: ['/images/crop-sesame.png'],
      },
    ]
    for (const l of listings) await insertListing(client, l)

    const [maizeListing, beansListing, riceListing, , coffeeListing, tomatoesListing, onionsListing] = listings
    const maize = maizeListing.id, beans = beansListing.id, rice = riceListing.id, coffee = coffeeListing.id
    const tomatoes = tomatoesListing.id, onions = onionsListing.id

    /* ---------------- purchase requests ---------------- */
    const reqPending = {
      id: id(), reference: 'REQ-7A21C4', listingId: maize, buyerId: daniel.id, farmerId: amina.id, commodityId: 'maize',
      quantity: 40, unit: '90 kg bag', offeredPrice: 63000, deliveryMethod: 'delivery',
      deliveryNote: 'Deliver to Kinondoni depot, Dar es Salaam. Buyer covers transport.',
      message: 'We are buying weekly for our milling clients. Can you hold 40 bags for delivery next week?',
      status: 'pending', createdAt: hoursAgo(5),
    }
    const reqCountered = {
      id: id(), reference: 'REQ-3D90B2', listingId: tomatoes, buyerId: fatuma.id, farmerId: neema.id, commodityId: 'tomatoes',
      quantity: 15, unit: '20 kg crate', offeredPrice: 48000, deliveryMethod: 'collection',
      deliveryNote: 'Collection at Monduli with our own pick-up.',
      message: 'We are testing demand in Morogoro before committing to a weekly order.',
      status: 'countered', counterPrice: 50500, counterQuantity: 15,
      counterNote: 'I can do TZS 50,500 per crate if you collect from the farm gate this week.',
      counteredBy: 'farmer', createdAt: hoursAgo(20),
    }
    const reqConfirmed = {
      id: id(), reference: 'REQ-5C11E8', listingId: rice, buyerId: daniel.id, farmerId: joseph.id, commodityId: 'rice',
      quantity: 24, unit: '25 kg bag', offeredPrice: 71500, deliveryMethod: 'delivery',
      deliveryNote: 'Delivery to Kariakoo shop, buyers pay transport.',
      message: 'Please confirm loading this Friday evening.', status: 'accepted', createdAt: daysAgo(3),
    }
    const reqCompleted = {
      id: id(), reference: 'REQ-9F42A6', listingId: beans, buyerId: fatuma.id, farmerId: amina.id, commodityId: 'beans',
      quantity: 12, unit: '100 kg bag', offeredPrice: 170000, deliveryMethod: 'collection',
      deliveryNote: 'Collected from Kiyowela trading centre.', message: 'Ready to collect on Saturday morning.',
      status: 'accepted', createdAt: daysAgo(9),
    }
    const reqRejected = {
      id: id(), reference: 'REQ-2B77D3', listingId: maize, buyerId: daniel.id, farmerId: amina.id, commodityId: 'maize',
      quantity: 80, unit: '90 kg bag', offeredPrice: 52000, deliveryMethod: 'collection',
      deliveryNote: '', message: 'Bulk offer for the whole harvest.', status: 'rejected', counteredBy: null,
      createdAt: daysAgo(7),
    }
    for (const r of [reqPending, reqCountered, reqConfirmed, reqCompleted, reqRejected]) {
      await client.query(
        `insert into purchase_request (id, reference, listing_id, buyer_id, farmer_id, commodity_id, quantity, unit, offered_price, delivery_method, delivery_note, message, status, counter_price, counter_quantity, counter_note, countered_by, responded_at, created_at, updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$19)`,
        [
          r.id, r.reference, r.listingId, r.buyerId, r.farmerId, r.commodityId, r.quantity, r.unit, r.offeredPrice,
          r.deliveryMethod, r.deliveryNote || null, r.message || null, r.status, r.counterPrice ?? null,
          r.counterQuantity ?? null, r.counterNote ?? null, r.counteredBy ?? null,
          ['accepted', 'rejected', 'cancelled'].includes(r.status) ? new Date(r.createdAt.getTime() + 3600_000) : null,
          r.createdAt,
        ]
      )
    }

    /* ---------------- orders ---------------- */
    const orderConfirmed = {
      id: id(), reference: 'ORD-4E12B7', requestId: reqConfirmed.id, listingId: rice, buyerId: daniel.id, farmerId: joseph.id,
      commodityId: 'rice', quantity: 24, unit: '25 kg bag', unitPrice: 71500, total: 24 * 71500,
      deliveryMethod: 'delivery', deliveryNote: reqConfirmed.deliveryNote, status: 'confirmed',
      createdAt: daysAgo(2.8), completedAt: null, events: [
        { status: 'accepted', title: 'Order created', note: `Joseph Mtei accepted the buyer's offer of TZS 71,500 per 25 kg bag.`, actorRole: 'farmer', createdAt: daysAgo(2.8) },
        { status: 'confirmed', title: 'Order confirmed', note: 'Daniel Kessy confirmed the order terms.', actorRole: 'buyer', createdAt: daysAgo(2.5) },
      ],
    }
    const orderCompleted = {
      id: id(), reference: 'ORD-8C30D5', requestId: reqCompleted.id, listingId: beans, buyerId: fatuma.id, farmerId: amina.id,
      commodityId: 'beans', quantity: 12, unit: '100 kg bag', unitPrice: 170000, total: 12 * 170000,
      deliveryMethod: 'collection', deliveryNote: reqCompleted.deliveryNote, status: 'completed',
      createdAt: daysAgo(8.6), completedAt: daysAgo(7.2), events: [
        { status: 'accepted', title: 'Order created', note: `Amina Mwakyusa accepted the buyer's offer of TZS 170,000 per 100 kg bag.`, actorRole: 'farmer', createdAt: daysAgo(8.6) },
        { status: 'confirmed', title: 'Order confirmed', note: 'Fatuma Salum confirmed the order terms.', actorRole: 'buyer', createdAt: daysAgo(8.2) },
        { status: 'completed', title: 'Order completed', note: 'Amina Mwakyusa marked the produce as handed over.', actorRole: 'farmer', createdAt: daysAgo(7.2) },
      ],
    }
    const orderCancelled = {
      id: id(), reference: 'ORD-1A95F0', requestId: null, listingId: onions, buyerId: fatuma.id, farmerId: neema.id,
      commodityId: 'onions', quantity: 6, unit: '25 kg bag', unitPrice: 60000, total: 6 * 60000,
      deliveryMethod: 'collection', deliveryNote: 'Collection at Monduli Juu.', status: 'cancelled',
      createdAt: daysAgo(14), completedAt: null, events: [
        { status: 'accepted', title: 'Order created', note: 'Order agreed by both parties.', actorRole: 'farmer', createdAt: daysAgo(14) },
        { status: 'cancelled', title: 'Order cancelled', note: 'Fatuma Salum cancelled the order before completion.', actorRole: 'buyer', createdAt: daysAgo(13.4) },
      ],
    }
    for (const o of [orderConfirmed, orderCompleted, orderCancelled]) {
      await client.query(
        `insert into "order" (id, reference, request_id, listing_id, buyer_id, farmer_id, commodity_id, quantity, unit, unit_price, total, delivery_method, delivery_note, status, created_at, updated_at, completed_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15,$16)`,
        [
          o.id, o.reference, o.requestId, o.listingId, o.buyerId, o.farmerId, o.commodityId, o.quantity, o.unit,
          o.unitPrice, o.total, o.deliveryMethod, o.deliveryNote || null, o.status, o.createdAt, o.completedAt,
        ]
      )
      for (const e of o.events) {
        await client.query(
          `insert into order_event (id, order_id, status, title, note, actor_role, created_at) values ($1,$2,$3,$4,$5,$6,$7)`,
          [id(), o.id, e.status, e.title, e.note, e.actorRole, e.createdAt]
        )
      }
    }
    // Mirrors the completed bean order against the live listing quantity.
    await client.query(`update listing set quantity = quantity - 12 where id = $1`, [beans])

    /* ---------------- messages ---------------- */
    const threadKey = [daniel.id, amina.id].sort().join('|')
    const messages = [
      { senderId: daniel.id, recipientId: amina.id, senderRole: 'buyer', body: 'Good morning Amina — is the 420-bag maize lot still available for weekly supply?', listingId: maize, createdAt: hoursAgo(26), readAt: hoursAgo(25) },
      { senderId: amina.id, recipientId: daniel.id, senderRole: 'farmer', body: 'Good morning Daniel. Yes, 420 bags are bagged and stored at Kiyowela. I can hold 40 bags for a week.', listingId: maize, createdAt: hoursAgo(25), readAt: hoursAgo(24.5) },
      { senderId: daniel.id, recipientId: amina.id, senderRole: 'buyer', body: 'Perfect. I have sent a request for 40 bags at TZS 63,000 with delivery to Kinondoni.', listingId: maize, createdAt: hoursAgo(5), readAt: null },
    ]
    for (const m of messages) {
      await client.query(
        `insert into message (id, thread_key, listing_id, sender_id, recipient_id, sender_role, body, read_at, created_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [id(), threadKey, m.listingId, m.senderId, m.recipientId, m.senderRole, m.body, m.readAt, m.createdAt]
      )
    }

    const riceThread = [daniel.id, joseph.id].sort().join('|')
    await client.query(
      `insert into message (id, thread_key, listing_id, sender_id, recipient_id, sender_role, body, read_at, created_at)
       values ($1,$2,$3,$4,$5,'farmer',$6,$7,$8)`,
      [id(), riceThread, rice, joseph.id, daniel.id, 'Order ORD-4E12B7 is loaded and will leave Rujewa tomorrow at 6am.', daysAgo(2.4), daysAgo(2.5)]
    )

    /* ---------------- favorites, views ---------------- */
    for (const [userId, item, days] of [
      [daniel.id, maize, 4], [daniel.id, coffee, 3], [fatuma.id, tomatoes, 2], [fatuma.id, onions, 6], [fatuma.id, coffee, 1],
    ]) {
      await client.query(`insert into favorite (user_id, listing_id, created_at) values ($1,$2,$3)`, [userId, item, daysAgo(days)])
    }
    for (const [userId, item, hours] of [
      [daniel.id, maize, 1], [daniel.id, rice, 2], [daniel.id, coffee, 3], [fatuma.id, tomatoes, 4], [fatuma.id, onions, 6],
    ]) {
      await client.query(
        `insert into recently_viewed (user_id, listing_id, viewed_at) values ($1,$2,$3)
         on conflict (user_id, listing_id) do update set viewed_at = excluded.viewed_at`,
        [userId, item, hoursAgo(hours)]
      )
    }

    /* ---------------- notifications ---------------- */
    const notifications = [
      { userId: amina.id, kind: 'request', title: 'New purchase request for Premium white maize — Mufindi', body: 'Daniel Kessy requested 40 90 kg bag at TZS 63,000 per 90 kg bag.', href: '/farmer/requests', read: false, createdAt: hoursAgo(5) },
      { userId: amina.id, kind: 'message', title: 'New message from Daniel Kessy', body: 'Perfect. I have sent a request for 40 bags at TZS 63,000 with delivery to Kinondoni.', href: '/farmer/messages', read: false, createdAt: hoursAgo(5) },
      { userId: amina.id, kind: 'listing', title: 'Your listing needs changes', body: '"Sunflower seed — Chamwino delivery" was not approved. Reason: Photos do not show the produce described.', href: '/farmer/listings', read: true, createdAt: daysAgo(2) },
      { userId: amina.id, kind: 'order', title: 'Order ORD-8C30D5 completed', body: 'You marked order ORD-8C30D5 as completed.', href: '/farmer/orders', read: true, createdAt: daysAgo(7.2) },
      { userId: daniel.id, kind: 'order', title: 'Order ORD-4E12B7 confirmed', body: 'You confirmed order ORD-4E12B7 for 24 25 kg bag of rice.', href: '/buyer/orders', read: false, createdAt: daysAgo(2.5) },
      { userId: daniel.id, kind: 'message', title: 'New message from Joseph Mtei', body: 'Order ORD-4E12B7 is loaded and will leave Rujewa tomorrow at 6am.', href: '/buyer/messages', read: false, createdAt: daysAgo(2.5) },
      { userId: daniel.id, kind: 'request', title: 'Your purchase request was declined', body: 'Amina Mwakyusa declined request REQ-2B77D3. You can browse other listings.', href: '/buyer/requests', read: true, createdAt: daysAgo(6.9) },
      { userId: fatuma.id, kind: 'request', title: 'The farmer sent a counter-offer', body: 'Neema Kimaro proposed TZS 50,500 per 20 kg crate for request REQ-3D90B2.', href: '/buyer/requests', read: false, createdAt: hoursAgo(19) },
      { userId: fatuma.id, kind: 'order', title: 'Order ORD-8C30D5 completed', body: 'Amina Mwakyusa marked order ORD-8C30D5 as completed.', href: '/buyer/orders', read: true, createdAt: daysAgo(7.2) },
      { userId: neema.id, kind: 'account', title: 'Verification pending', body: 'An administrator will review your farm details. Verified farmers show a trust badge on listings.', href: '/farmer/profile', read: false, createdAt: daysAgo(11) },
      { userId: joseph.id, kind: 'listing', title: 'Listing submitted for review', body: '"Yellow maize — Mbarali farms" is awaiting administrator approval before it appears in the marketplace.', href: '/farmer/listings', read: false, createdAt: hoursAgo(9) },
      { userId: joseph.id, kind: 'listing', title: 'Your listing is now live', body: '"Mbeya aromatic rice — new harvest" was approved and is visible in the marketplace.', href: '/farmer/listings', read: true, createdAt: daysAgo(3.8) },
    ]
    for (const n of notifications) await notify(client, n)

    /* ---------------- moderation report ---------------- */
    await client.query(
      `insert into moderation_report (id, reporter_id, listing_id, subject, reason, details, status, created_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,'open',$7,$7)`,
      [
        id(), fatuma.id, listings[3].id, listings[3].title, 'Suspicious pricing',
        'The asking price for yellow maize is well below every market we track in Mbeya. Please confirm the farmer and the lot before it goes live.',
        daysAgo(1),
      ]
    )

    await client.query('commit')
    console.log('Demo marketplace seeded.')
    console.log(`Demo accounts (password: ${DEMO_PASSWORD}):`)
    console.log('  admin   grace@shambapulse.co.tz')
    console.log('  farmer  amina@shambapulse.co.tz')
    console.log('  buyer   daniel@shambapulse.co.tz')
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

await main()
