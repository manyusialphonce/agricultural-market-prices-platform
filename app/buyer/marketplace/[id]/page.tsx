import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Eye,
  MapPin,
  Package,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { ListingActions } from '@/components/marketplace/listing-actions'
import { ListingCard } from '@/components/marketplace/listing-card'
import { ListingGallery } from '@/components/marketplace/listing-gallery'
import { Badge, TrendBadge } from '@/components/shared/status-badge'
import { getCommoditySummary, getRegion } from '@/lib/data'
import { formatDate, formatNumber, formatPct, formatTZS } from '@/lib/format'
import { getActiveListings, getFavoriteIds, getListingById } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const listing = await getListingById(id)
  return { title: listing ? listing.title : 'Listing not found' }
}

export default async function BuyerListingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole('buyer')
  const { id } = await params
  const listing = await getListingById(id)
  if (!listing) notFound()

  const [favoriteIds, active] = await Promise.all([getFavoriteIds(user.id), getActiveListings()])
  const similar = active.filter((item) => item.commodityId === listing.commodityId && item.id !== listing.id).slice(0, 3)
  const summary = getCommoditySummary(listing.commodityId, 'wholesale')
  const region = getRegion(listing.regionId)

  if (listing.status !== 'active' || listing.quantity <= 0) {
    const message =
      listing.status === 'sold_out' || listing.quantity <= 0
        ? 'This lot has been sold. Browse other listings from this farmer or similar produce in the marketplace.'
        : listing.status === 'pending'
          ? 'This listing is still being reviewed by the ShambaPulse team.'
          : 'This listing is not available right now.'
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">Listing unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
        <Link
          href="/buyer/marketplace"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to marketplace
        </Link>
      </div>
    )
  }

  const priceGapPct = summary && summary.avg > 0 ? ((listing.pricePerUnit - summary.avg) / summary.avg) * 100 : null

  return (
    <div>
      <Link
        href="/buyer/marketplace"
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <ListingGallery images={listing.images} title={listing.title} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{listing.commodityName}</Badge>
              {listing.farmerVerified && (
                <Badge tone="success" icon={BadgeCheck}>
                  Verified farmer
                </Badge>
              )}
              <span className="text-[12.5px] text-muted-foreground">Listed {formatDate(listing.createdAt, 'long')}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl leading-tight font-extrabold tracking-tight text-foreground sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden="true" />
                {listing.district}, {listing.regionName}
                {region ? '' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-3.5" aria-hidden="true" />
                {formatNumber(listing.views)} views
              </span>
            </p>
          </div>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">About this produce</h2>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{listing.description}</p>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">Listing details</h2>
            <dl className="mt-4 grid gap-4 text-[13px] sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Package className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Available quantity</dt>
                  <dd className="font-semibold text-foreground tabular-nums">
                    {formatNumber(listing.quantity)} {listing.unit}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Store className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Minimum order</dt>
                  <dd className="font-semibold text-foreground tabular-nums">
                    {formatNumber(listing.minOrderQty)} {listing.unit}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Collection point</dt>
                  <dd className="font-semibold text-foreground">{listing.location || `${listing.district}, ${listing.regionName}`}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Last updated</dt>
                  <dd className="font-semibold text-foreground">{formatDate(listing.updatedAt, 'long')}</dd>
                </div>
              </div>
            </dl>
          </section>

          {similar.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-foreground">
                More {listing.commodityName.toLowerCase()} listings
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {similar.map((item) => (
                  <ListingCard key={item.id} listing={item} href={`/buyer/marketplace/${item.id}`} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Asking price</p>
            <p className="mt-1 font-display text-3xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
              {formatTZS(listing.pricePerUnit)}
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              per {listing.unit} · {formatNumber(listing.quantity)} {listing.unit} available
            </p>

            {summary && (
              <div className="mt-4 rounded-xl bg-background p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-muted-foreground">National wholesale average</p>
                  <TrendBadge value={summary.changePct} label="7 day change" />
                </div>
                <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                  {formatTZS(Math.round(summary.avg))} / {listing.unit}
                </p>
                {priceGapPct !== null && (
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                    This listing is{' '}
                    <span className={priceGapPct <= 0 ? 'font-semibold text-positive' : 'font-semibold text-destructive'}>
                      {formatPct(Math.abs(priceGapPct), 1, false)} {priceGapPct <= 0 ? 'below' : 'above'}
                    </span>{' '}
                    the average across {summary.marketCount} recorded markets.
                  </p>
                )}
              </div>
            )}

            <div className="mt-4">
              <ListingActions listing={listing} initialFavorite={favoriteIds.includes(listing.id)} />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Farmer</p>
            <div className="mt-2.5 flex items-center gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
                {listing.farmerName
                  .split(' ')
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join('')}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {listing.farmerName}
                  {listing.farmerVerified && <BadgeCheck className="size-4 text-primary" aria-label="Verified farmer" />}
                </p>
                <p className="text-[12.5px] text-muted-foreground">
                  {listing.district}, {listing.regionName}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-primary">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Farmers only see your name and phone number after you send a purchase request or message.
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
