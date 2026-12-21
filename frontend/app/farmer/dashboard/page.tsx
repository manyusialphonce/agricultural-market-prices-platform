import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  ChartLine,
  ClipboardList,
  HandCoins,
  MapPin,
  Package,
  Plus,
  Truck,
} from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { ListingStatus, OrderStatus, RequestStatus } from '@/components/marketplace/status-pill'
import { Panel, PanelBody, PanelHeader } from '@/components/shared/panel'
import { Badge, TrendBadge } from '@/components/shared/status-badge'
import { getCommoditySummary, getRegion } from '@/lib/data'
import { formatDate, formatNumber, formatTZS, formatTimeAgo } from '@/lib/format'
import { getFarmerListings, getOrdersForFarmer, getRequestsForFarmer } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Farmer dashboard' }

export default async function FarmerDashboardPage() {
  const user = await requireRole('farmer')
  const [listings, requests, orders] = await Promise.all([
    getFarmerListings(user.id),
    getRequestsForFarmer(user.id),
    getOrdersForFarmer(user.id),
  ])

  const region = user.regionId ? getRegion(user.regionId) : undefined
  const location = [user.district, region?.name].filter(Boolean).join(', ')
  const liveListings = listings.filter((item) => item.status === 'active')
  const inReview = listings.filter((item) => item.status === 'pending')
  const openRequests = requests.filter((item) => ['pending', 'countered'].includes(item.status))
  const activeOrders = orders.filter((item) => ['accepted', 'confirmed'].includes(item.status))
  const completedOrders = orders.filter((item) => item.status === 'completed')
  const completedValue = completedOrders.reduce((sum, item) => sum + item.total, 0)

  const cropIds = user.crops.length > 0 ? user.crops : ['maize', 'beans', 'tomatoes']
  const cropSummaries = cropIds
    .map((id) => getCommoditySummary(id, 'wholesale'))
    .filter((summary): summary is NonNullable<typeof summary> => Boolean(summary))
    .slice(0, 4)

  const stats = [
    { label: 'Live listings', value: formatNumber(liveListings.length), hint: `${inReview.length} awaiting review`, href: '/farmer/listings', icon: Package },
    { label: 'Open requests', value: formatNumber(openRequests.length), hint: 'Buyers waiting for your reply', href: '/farmer/requests', icon: HandCoins },
    { label: 'Orders in progress', value: formatNumber(activeOrders.length), hint: 'Accepted or confirmed orders', href: '/farmer/orders', icon: Truck },
    { label: 'Completed sales', value: formatTZS(completedValue, { compact: true }), hint: `${completedOrders.length} completed order${completedOrders.length === 1 ? '' : 's'}`, href: '/farmer/orders', icon: ChartLine },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Farmer portal"
        title={`Habari, ${user.name.split(' ')[0]}`}
        description={`Buyer requests, orders and market prices for ${location || 'your area'} as of ${formatDate(new Date(), 'long')}.`}
        actions={
          <>
            <Link
              href="/farmer/listings/new"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create listing
            </Link>
            <Link
              href="/farmer/requests"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ClipboardList className="size-4" aria-hidden="true" />
              Purchase requests
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-ring/50"
          >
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
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Panel>
            <PanelHeader
              title="Incoming purchase requests"
              description="Respond quickly — buyers often approach several farmers at once."
              icon={HandCoins}
              action={
                <Link href="/farmer/requests" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  All requests
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {requests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
                  No buyer requests yet. Create or relist produce so buyers can find you.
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
                          <span className="truncate text-[13.5px] font-semibold text-foreground">
                            {request.buyerName} · {request.listingTitle}
                          </span>
                          <RequestStatus status={request.status} />
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
                          {formatNumber(request.quantity)} {request.unit} at {formatTZS(request.offeredPrice)} per {request.unit}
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
              title="Orders"
              description="Confirm orders, mark them completed when produce is handed over."
              icon={Truck}
              action={
                <Link href="/farmer/orders" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  All orders
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {orders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
                  Orders appear here automatically when you accept a buyer request or a buyer accepts your counter-offer.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {orders.slice(0, 3).map((order) => (
                    <li key={order.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">{order.listingTitle}</span>
                          <OrderStatus status={order.status} />
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                          <span className="font-mono">{order.reference}</span> · {order.buyerName} · {formatTZS(order.total)}
                        </p>
                      </div>
                      <span className="text-[12px] text-muted-foreground">{formatDate(order.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader
              title="Your listings"
              description="Keep prices and available quantities up to date."
              icon={Package}
              action={
                <Link href="/farmer/listings" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                  Manage listings
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <PanelBody>
              {listings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-[13px] text-muted-foreground">
                  You have not created any listings yet.{' '}
                  <Link href="/farmer/listings/new" className="font-medium text-primary hover:underline">
                    List your first harvest
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {listings.slice(0, 4).map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image src={item.coverImage} alt="" fill sizes="44px" className="object-cover" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">{item.title}</span>
                          <ListingStatus status={item.status} />
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
                          {formatTZS(item.pricePerUnit)} / {item.unit} · {formatNumber(item.quantity)} {item.unit} available
                        </p>
                      </div>
                      <Link
                        href={`/farmer/listings/${item.id}/edit`}
                        className="text-[12.5px] font-medium text-primary hover:underline"
                      >
                        Edit
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </div>

        <div className="flex flex-col gap-5">
          <Panel>
            <PanelHeader title="Market prices for your crops" description="Latest wholesale averages." icon={ChartLine} />
            <PanelBody className="flex flex-col gap-3">
              {cropSummaries.map((summary) => (
                <Link
                  key={summary.commodity.id}
                  href={`/farmer/price-history?commodity=${summary.commodity.id}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-ring/50"
                >
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <Image src={summary.commodity.image} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-foreground">{summary.commodity.name}</span>
                    <span className="block text-[12px] text-muted-foreground tabular-nums">
                      {formatTZS(summary.avg)} / {summary.commodity.unit} · best at {summary.maxMarket.name}
                    </span>
                  </span>
                  <TrendBadge value={summary.changePct} label="7 day change" />
                </Link>
              ))}
              <Link href="/farmer/compare" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
                Compare net returns across markets
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader title="Your seller account" />
            <PanelBody className="flex flex-col gap-3 text-[13px]">
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {location || 'Location not set'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">Farmer</Badge>
                {user.verified ? (
                  <Badge tone="success" icon={BadgeCheck}>
                    Verified farmer
                  </Badge>
                ) : (
                  <Badge tone="warning">Verification pending</Badge>
                )}
              </div>
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                {user.verified
                  ? 'Your verified badge is shown on every live listing to build buyer confidence.'
                  : 'An administrator reviews farm details before adding the verified badge to your listings.'}
              </p>
              <Link href="/farmer/profile" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
                Update profile
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </PanelBody>
          </Panel>
        </div>
      </div>
    </div>
  )
}
