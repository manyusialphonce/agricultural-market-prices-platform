'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, Loader2, Pencil, Pause, Play, Trash2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ListingStatus } from '@/components/marketplace/status-pill'
import { formatDate, formatNumber, formatTZS } from '@/lib/format'
import type { ListingSummary } from '@/lib/marketplace'
import { deleteListing, setListingStatus } from '@/app/actions/marketplace'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Live' },
  { id: 'pending', label: 'In review' },
  { id: 'attention', label: 'Needs changes' },
  { id: 'inactive', label: 'Paused & sold out' },
] as const

export function MyListings({
  listings,
  requestCounts,
}: {
  listings: ListingSummary[]
  requestCounts: Record<string, number>
}) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('all')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null)

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: listings.length }
    for (const item of listings) {
      const bucket =
        item.status === 'active'
          ? 'active'
          : item.status === 'pending'
            ? 'pending'
            : ['rejected', 'removed'].includes(item.status)
              ? 'attention'
              : 'inactive'
      result[bucket] = (result[bucket] ?? 0) + 1
    }
    return result
  }, [listings])

  const visible = listings.filter((item) => {
    if (tab === 'all') return true
    if (tab === 'active') return item.status === 'active'
    if (tab === 'pending') return item.status === 'pending'
    if (tab === 'attention') return ['rejected', 'removed'].includes(item.status)
    return ['paused', 'sold_out'].includes(item.status)
  })

  async function changeStatus(id: string, status: 'active' | 'paused' | 'sold_out', message: string) {
    setBusyId(id)
    try {
      const result = await setListingStatus(id, status)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(message)
      router.refresh()
    } catch (error) {
      console.log('[v0] listing status change failed:', error)
      toast.error('We could not update this listing. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function removeListing(id: string) {
    setBusyId(id)
    try {
      const result = await deleteListing(id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Listing deleted')
      setConfirmDelete(null)
      router.refresh()
    } catch (error) {
      console.log('[v0] listing delete failed:', error)
      toast.error('We could not delete this listing. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  if (listings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <p className="font-display text-lg font-bold tracking-tight text-foreground">You have not listed any produce yet</p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Create your first listing so buyers across Tanzania can find your harvest, send purchase requests and negotiate
          with you directly.
        </p>
        <Link
          href="/farmer/listings/new"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Create a listing
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Filter listings by status" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors',
              tab === item.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            )}
          >
            {item.label}
            <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', tab === item.id ? 'bg-primary-foreground/20' : 'bg-muted')}>
              {counts[item.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          No listings in this view.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((item) => {
            const busy = busyId === item.id
            const waiting = requestCounts[item.id] ?? 0
            const canPause = item.status === 'active'
            const canResume = ['paused', 'sold_out'].includes(item.status)

            return (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <Image src={item.coverImage} alt={item.title} fill sizes="80px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] text-muted-foreground">{item.commodityName}</span>
                      <ListingStatus status={item.status} />
                      {waiting > 0 && (
                        <span className="rounded-full bg-info-soft px-2 py-0.5 text-[11px] font-semibold text-info">
                          {waiting} open request{waiting > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatTZS(item.pricePerUnit)} / {item.unit}
                      </span>
                      <span className="tabular-nums">
                        {formatNumber(item.quantity)} {item.unit} available
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3.5" aria-hidden="true" />
                        {formatNumber(item.views)} views
                      </span>
                      <span>Updated {formatDate(item.updatedAt)}</span>
                    </p>

                    {item.status === 'pending' && (
                      <p className="mt-2 rounded-xl bg-warning-soft px-3 py-2 text-[12.5px] leading-relaxed text-amber-700 dark:text-amber-300">
                        In review — a ShambaPulse administrator checks every new or edited listing before it appears in the
                        marketplace.
                      </p>
                    )}
                    {['rejected', 'removed'].includes(item.status) && (
                      <p className="mt-2 flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2 text-[12.5px] leading-relaxed text-destructive">
                        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="font-semibold">Reviewer note:</span>{' '}
                          {item.rejectionReason || 'This listing did not meet the marketplace guidelines.'}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Link
                    href={`/farmer/listings/${item.id}/edit`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    {['rejected', 'removed'].includes(item.status) ? 'Edit & resubmit' : 'Edit'}
                  </Link>

                  {canPause && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => changeStatus(item.id, 'paused', 'Listing paused — hidden from buyers')}
                      className="h-9 rounded-xl"
                    >
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-3.5" />}
                      Pause
                    </Button>
                  )}
                  {item.status === 'active' && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => changeStatus(item.id, 'sold_out', 'Listing marked as sold out')}
                      className="h-9 rounded-xl"
                    >
                      Mark sold out
                    </Button>
                  )}
                  {canResume && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => changeStatus(item.id, 'active', 'Listing is live again')}
                      className="h-9 rounded-xl"
                    >
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-3.5" />}
                      Relist
                    </Button>
                  )}

                  {confirmDelete === item.id ? (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <span className="text-[13px] text-muted-foreground">Delete this listing?</span>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={busy}
                        onClick={() => removeListing(item.id)}
                        className="h-9 rounded-xl"
                      >
                        Yes, delete
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setConfirmDelete(null)} className="h-9 rounded-xl">
                        Keep
                      </Button>
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setConfirmDelete(item.id)}
                      className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
