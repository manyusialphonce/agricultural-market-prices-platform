import Link from 'next/link'
import { Bookmark } from 'lucide-react'
import { PageHeader } from '@/components/marketplace/page-header'
import { ListingCard } from '@/components/marketplace/listing-card'
import { getFavoriteListings } from '@/lib/marketplace'
import { requireRole } from '@/lib/session'

export const metadata = { title: 'Favorites' }

export default async function BuyerFavoritesPage() {
  const user = await requireRole('buyer')
  const favorites = await getFavoriteListings(user.id)
  const live = favorites.filter((item) => item.status === 'active')

  return (
    <div>
      <PageHeader
        eyebrow="Favorites"
        title="Saved produce"
        description="Listings you saved to compare later. Listings that are no longer available stay visible here so you know what changed."
      />
      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
            <Bookmark className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-lg font-bold tracking-tight text-foreground">Nothing saved yet</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Tap &ldquo;Save&rdquo; on any listing to keep it here for quick access when you are ready to send a purchase request.
          </p>
          <Link
            href="/buyer/marketplace"
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Browse the marketplace
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">{live.length}</span> of {favorites.length} saved listings are
            currently available.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {favorites.map((item) => (
              <ListingCard key={item.id} listing={item} href={`/buyer/marketplace/${item.id}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
