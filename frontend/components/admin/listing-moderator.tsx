'use client'

import * as React from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { BadgeCheck, Check, Eye, Loader2, Pause, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ListingStatus } from '@/components/marketplace/status-pill'
import { adminSetListingStatus } from '@/app/actions/marketplace'
import { formatDate, formatNumber, formatTZS } from '@/lib/format'
import type { ListingSummary } from '@/lib/marketplace'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'pending', label: 'Pending review' },
  { id: 'active', label: 'Live' },
  { id: 'flagged', label: 'Rejected & removed' },
  { id: 'all', label: 'All listings' },
] as const

export function ListingModerator({ listings }: { listings: ListingSummary[] }) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('pending')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [decision, setDecision] = React.useState<{ id: string; action: 'reject' | 'pause' | 'remove' } | null>(null)
  const [reason, setReason] = React.useState('')

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: listings.length, active: 0, pending: 0, flagged: 0 }
    for (const item of listings) {
      if (item.status === 'pending') result.pending += 1
      else if (item.status === 'active' || item.status === 'sold_out') result.active += 1
      else if (['rejected', 'removed', 'paused'].includes(item.status)) result.flagged += 1
    }
    return result
  }, [listings])

  const visible = listings.filter((item) => {
    if (tab === 'all') return true
    if (tab === 'pending') return item.status === 'pending'
    if (tab === 'active') return ['active', 'sold_out'].includes(item.status)
    return ['rejected', 'removed', 'paused'].includes(item.status)
  })

  async function act(id: string, action: 'approve' | 'reject' | 'pause' | 'remove', note?: string) {
    setBusyId(id)
    try {
      const result = await adminSetListingStatus({ listingId: id, action, reason: note })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const messages: Record<typeof action, string> = {
        approve: 'Listing approved and published to the marketplace',
        reject: 'Listing returned to the farmer with your note',
        pause: 'Listing paused and hidden from buyers',
        remove: 'Listing removed from the marketplace',
      }
      toast.success(messages[action])
      setDecision(null)
      setReason('')
      router.refresh()
    } catch (error) {
      console.log('[v0] listing moderation failed:', error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Filter listings" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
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
          {tab === 'pending' ? 'Nothing is waiting for review. New and edited listings will appear here.' : 'No listings in this view.'}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((item) => {
            const busy = busyId === item.id
            const isDeciding = decision?.id === item.id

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
                      <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                        <Eye className="size-3.5" aria-hidden="true" />
                        {formatNumber(item.views)}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[12.5px] text-muted-foreground">
                      {item.farmerName}
                      {item.farmerVerified && <BadgeCheck className="ml-1 inline size-3.5 text-primary" aria-label="Verified farmer" />} ·{' '}
                      {item.district}, {item.regionName} · submitted {formatDate(item.createdAt)}
                    </p>
                    <p className="mt-1 text-[12.5px] font-semibold text-foreground tabular-nums">
                      {formatTZS(item.pricePerUnit)} / {item.unit} · {formatNumber(item.quantity)} {item.unit} available · min order{' '}
                      {formatNumber(item.minOrderQty)}
                    </p>
                    <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">{item.description}</p>
                    {item.rejectionReason && ['rejected', 'removed', 'paused'].includes(item.status) && (
                      <p className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-[12.5px] leading-relaxed text-destructive">
                        <span className="font-semibold">Note sent to farmer:</span> {item.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                {isDeciding ? (
                  <div className="mt-4 rounded-xl border border-border bg-background p-4">
                    <label htmlFor={`listing-reason-${item.id}`} className="text-[12.5px] font-medium text-foreground">
                      {decision?.action === 'reject'
                        ? 'What does the farmer need to change?'
                        : decision?.action === 'pause'
                          ? 'Why is this listing being paused?'
                          : 'Why is this listing being removed?'}
                    </label>
                    <Textarea
                      id={`listing-reason-${item.id}`}
                      rows={2}
                      maxLength={300}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="This note is shown to the farmer in their notifications."
                      className="mt-1.5 text-sm"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={busy}
                        onClick={() => act(item.id, decision!.action, reason)}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
                        {decision?.action === 'reject' ? 'Send back to farmer' : decision?.action === 'pause' ? 'Pause listing' : 'Remove listing'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setDecision(null)
                          setReason('')
                        }}
                        className="h-9 rounded-xl"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {item.status === 'pending' && (
                      <>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => act(item.id, 'approve')}
                          className="h-9 rounded-xl"
                        >
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                          Approve & publish
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() => {
                            setDecision({ id: item.id, action: 'reject' })
                            setReason('')
                          }}
                          className="h-9 rounded-xl"
                        >
                          <X className="size-4" />
                          Return for changes
                        </Button>
                      </>
                    )}
                    {['active', 'sold_out'].includes(item.status) && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setDecision({ id: item.id, action: 'pause' })
                            setReason('')
                          }}
                          className="h-9 rounded-xl"
                        >
                          <Pause className="size-3.5" />
                          Pause listing
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => {
                            setDecision({ id: item.id, action: 'remove' })
                            setReason('')
                          }}
                          className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                        >
                          <Trash2 className="size-3.5" />
                          Remove from marketplace
                        </Button>
                      </>
                    )}
                    {['paused', 'rejected', 'removed'].includes(item.status) && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => act(item.id, 'approve')}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                        Approve & publish
                      </Button>
                    )}
                    <a
                      href={`/buyer/marketplace/${item.id}`}
                      className="ml-auto text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
                    >
                      Preview listing page
                    </a>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
