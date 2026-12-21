import Link from 'next/link'
import Image from 'next/image'
import { BadgeCheck, MapPin, Package } from 'lucide-react'
import { Badge } from '@/components/shared/status-badge'
import { formatNumber, formatTZS } from '@/lib/format'
import type { ListingSummary } from '@/lib/marketplace'
import { cn } from '@/lib/utils'

export function ListingCard({
  listing,
  href,
  className,
}: {
  listing: ListingSummary
  href: string
  className?: string
}) {
  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-ring/50',
        className
      )}
    >
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-muted">
        <Image
          src={listing.coverImage}
          alt={listing.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute top-3 left-3">
          <Badge tone="brand" className="bg-card/95 backdrop-blur-sm">
            {listing.commodityName}
          </Badge>
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
            <Link href={href} className="hover:text-primary">
              {listing.title}
            </Link>
          </h3>
        </div>

        <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {listing.district}, {listing.regionName}
          </span>
        </p>

        <div className="mt-1 flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-lg leading-none font-extrabold tracking-tight text-foreground tabular-nums">
              {formatTZS(listing.pricePerUnit)}
            </p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">per {listing.unit}</p>
          </div>
          <p className="flex items-center gap-1 text-[12px] font-medium text-foreground tabular-nums">
            <Package className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {formatNumber(listing.quantity)} {listing.unit}
          </p>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 border-t border-border pt-3 text-[12px] text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium text-foreground">{listing.farmerName}</span>
            {listing.farmerVerified && (
              <span className="inline-flex items-center gap-0.5 text-primary" title="Verified farmer">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Verified farmer</span>
              </span>
            )}
          </span>
          <span className="shrink-0 tabular-nums">Min {formatNumber(listing.minOrderQty)}</span>
        </div>
      </div>
    </article>
  )
}
