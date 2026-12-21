import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  Bookmark,
  Clock3,
  GitCompareArrows,
  HandCoins,
  MessageSquare,
  ShoppingBasket,
  TrendingDown,
  TrendingUp,
  Truck,
} from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { ListingCard } from '@/components/marketplace/listing-card'
import { OrderStatus, RequestStatus } from '@/components/marketplace/status-pill'
import { Panel, PanelBody, PanelHeader } from '@/components/shared/panel'
import { TrendBadge } from '@/components/shared/status-badge'
import {
  getActiveListings,
  getFavoriteListings,
  getNotifications,
  getOrdersForBuyer,
  getRecentlyViewed,
  getRequestsForBuyer,
  getUnreadNotificationCount,
} from '@/lib/marketplace'
import { getAllCommoditySummaries, getCommodity } from '@/lib/data'
import { formatDate, formatNumber, formatTZS, formatTimeAgo } from '@/lib/format'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Buyer dashboard' }

export default async function BuyerDashboardPage() {
  const user = await requireRole('buyer')
  const [listings, favorites, recentlyViewed, requests, orders, unreadCount, notifications] = await Promise.all([
    getActiveListings(),
    getFavoriteListings(user.id),
    getRecentlyViewed(user.id, 6),
    getRequestsForBuyer(user.id),
    getOrdersForBuyer(user.id),
    getUnreadNotificationCount(user.id),
    getNotifications(user.id, 4),
  ])

  const openRequests = requests.filter((item) => ['pending', 'countered'].includes(item.status))
  const activeOrders = orders.filter((item) => ['accepted', 'confirmed'].includes(item.status))
  const summaries = getAllCommoditySummaries('wholesale')
  const movers = [...summaries].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 4)
  const freshListings = listings.slice(0, 3)
  const favoriteCommodityIds = Array.from(new Set(favorites.map((item) => item.commodityId)))

  const stats = [
    { label: 'Open requests', value: formatNumber(openRequests.length), hint: 'Awaiting a farmer response or your decision', icon: HandCoins },
    { label: 'Orders in progress', value: formatNumber(activeOrders.length), hint: 'Accepted or confirmed orders', icon: Truck },
    { label: 'Saved listings', value: formatNumber(favorites.length), hint: 'Produce you are tracking', icon: Bookmark },
    { label: 'Unread notifications', value: formatNumber(unreadCount), hint: 'Requests, orders and messages', icon: MessageSquare },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Buyer portal"
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        description="Track your purchase requests and orders, discover fresh produce from verified farmers and compare commodities before you negotiate."
        actions={
          <>
            <Link
              href="/buyer/marketplace"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ShoppingBasket className="size-4" aria-hidden="true" />
              Browse marketplace
            </Link>
            <Link
              href="/buyer/compare"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <GitCompareArrows className="size-4" aria-hidden="true" />
              Compare commodities
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-medium text-muted-foreground">{stat.label}</p>
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <stat.icon className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Panel>
            <PanelHeader
              title="Purchase requests"
              description="Offers you have sent to farmers and counter-offers awaiting your answer."
              icon={HandCoins}
              action={
                <Link href="/buyer/requests" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  All requests
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {requests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
                  You have not sent any purchase requests yet.{' '}
                  <Link href="/buyer/marketplace" className="font-medium text-primary hover:underline">
                    Find produce
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {requests.slice(0, 4).map((request) => (
                    <li key={request.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image src={request.listingImage} alt="" fill sizes="44px" className="object-cover" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">{request.listingTitle}</span>
                          <RequestStatus status={request.status} />
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                          {formatNumber(request.quantity)} {request.unit} · offered {formatTZS(request.offeredPrice)} per {request.unit} · {request.farmerName}
                        </p>
                      </div>
                      <span className="text-[12px] text-muted-foreground">{formatTimeAgo(request.createdAt, new Date())}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              title="Active orders"
              description="Confirm accepted orders and follow them through to completion."
              icon={Truck}
              action={
                <Link href="/buyer/orders" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  All orders
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {activeOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
                  No orders in progress. Orders appear here once a farmer accepts your request or you accept a counter-offer.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {activeOrders.slice(0, 3).map((order) => (
                    <li key={order.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image src={order.listingImage} alt="" fill sizes="44px" className="object-cover" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">{order.listingTitle}</span>
                          <OrderStatus status={order.status} />
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                          <span className="font-mono">{order.reference}</span> · {formatNumber(order.quantity)} {order.unit} ·{' '}
                          {formatTZS(order.total)} · {order.farmerName}
                        </p>
                      </div>
                      <span className="text-[12px] text-muted-foreground">{formatDate(order.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-foreground">Recently listed produce</h2>
                <p className="text-[13px] text-muted-foreground">Fresh listings approved by the ShambaPulse review team.</p>
              </div>
              <Link href="/buyer/marketplace" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                Marketplace
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            {freshListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-[13px] text-muted-foreground">
                No approved listings are live yet. Check back shortly.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {freshListings.map((item) => (
                  <ListingCard key={item.id} listing={item} href={`/buyer/marketplace/${item.id}`} />
                ))}
              </div>
            )}
          </section>

          {recentlyViewed.length > 0 && (
            <Panel>
              <PanelHeader
                title="Recently viewed products"
                description="Pick up where you left off."
                icon={Clock3}
              />
              <PanelBody>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {recentlyViewed.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/buyer/marketplace/${item.id}`}
                        className="flex items-center gap-3 rounded-xl border border-border bg-background p-2.5 transition-colors hover:border-ring/50"
                      >
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <Image src={item.coverImage} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-foreground">{item.title}</span>
                          <span className="block text-[12px] text-muted-foreground tabular-nums">
                            {formatTZS(item.pricePerUnit)} / {item.unit} · {item.district}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </PanelBody>
            </Panel>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Panel>
            <PanelHeader title="Market price insights" description="Largest wholesale moves this week." icon={TrendingUp} />
            <PanelBody className="flex flex-col gap-3">
              {movers.map((summary) => (
                <Link
                  key={summary.commodity.id}
                  href={`/buyer/compare?commodities=${summary.commodity.id}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-ring/50"
                >
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <Image src={summary.commodity.image} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-foreground">{summary.commodity.name}</span>
                    <span className="block text-[12px] text-muted-foreground tabular-nums">
                      {formatTZS(summary.avg)} / {summary.commodity.unit}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {summary.changePct >= 0 ? (
                      <TrendingUp className="size-4 text-positive" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="size-4 text-destructive" aria-hidden="true" />
                    )}
                    <TrendBadge value={summary.changePct} label="7 day change" />
                  </span>
                </Link>
              ))}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader title="Favorite commodities" description="Categories you have saved listings in." icon={Bookmark} />
            <PanelBody>
              {favoriteCommodityIds.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-background px-4 py-6 text-center text-[13px] text-muted-foreground">
                  Save listings you like and their commodities will show here.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {favoriteCommodityIds.map((id) => {
                    const commodity = getCommodity(id)
                    const count = favorites.filter((item) => item.commodityId === id).length
                    return (
                      <Link
                        key={id}
                        href={`/buyer/marketplace?commodity=${id}`}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1.5 pr-3 pl-2 text-[12.5px] font-medium text-foreground transition-colors hover:border-ring/50"
                      >
                        {commodity && (
                          <span className="relative size-6 overflow-hidden rounded-full bg-muted">
                            <Image src={commodity.image} alt="" fill sizes="24px" className="object-cover" />
                          </span>
                        )}
                        {commodity?.name ?? id}
                        <span className="text-muted-foreground tabular-nums">{count}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              title="Notifications"
              icon={MessageSquare}
              action={
                <Link href="/buyer/notifications" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {notifications.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">No notifications yet.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {notifications.map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5">
                      <span
                        className={`mt-1.5 size-1.5 shrink-0 rounded-full ${item.read ? 'bg-border' : 'bg-primary'}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] leading-snug font-medium text-foreground">{item.title}</p>
                        <p className="text-[12px] text-muted-foreground">{formatTimeAgo(item.createdAt, new Date())}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </div>
      </div>
    </div>
  )
}
