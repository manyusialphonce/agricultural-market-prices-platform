'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ReportStatus } from '@/components/marketplace/status-pill'
import { adminResolveReport } from '@/app/actions/marketplace'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

export type ModerationReportRow = {
  id: string
  subject: string
  reason: string
  details: string | null
  status: string
  resolutionNote: string | null
  createdAt: string
  reporterName: string
  reporterRole: string
  listingId: string | null
  listingStatus: string | null
}

const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'reviewing', label: 'Reviewing' },
  { id: 'closed', label: 'Resolved & dismissed' },
  { id: 'all', label: 'All reports' },
] as const

export function ModerationManager({ reports }: { reports: ModerationReportRow[] }) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('open')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [closing, setClosing] = React.useState<{ id: string; status: 'resolved' | 'dismissed' } | null>(null)
  const [note, setNote] = React.useState('')

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: reports.length, open: 0, reviewing: 0, closed: 0 }
    for (const item of reports) {
      if (item.status === 'open') result.open += 1
      else if (item.status === 'reviewing') result.reviewing += 1
      else result.closed += 1
    }
    return result
  }, [reports])

  const visible = reports.filter((item) => {
    if (tab === 'all') return true
    if (tab === 'closed') return ['resolved', 'dismissed'].includes(item.status)
    return item.status === tab
  })

  async function act(id: string, status: 'reviewing' | 'resolved' | 'dismissed', text?: string) {
    setBusyId(id)
    try {
      const result = await adminResolveReport({ reportId: id, status, note: text })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(
        status === 'reviewing' ? 'Report marked as reviewing' : status === 'resolved' ? 'Report resolved' : 'Report dismissed'
      )
      setClosing(null)
      setNote('')
      router.refresh()
    } catch (error) {
      console.log('[v0] report action failed:', error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Filter reports" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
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
          {tab === 'open' ? 'No open reports. Suspicious listing reports from buyers and farmers will appear here.' : 'No reports in this view.'}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((report) => {
            const busy = busyId === report.id
            const isClosing = closing?.id === report.id

            return (
              <li key={report.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <ReportStatus status={report.status} />
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">
                        {report.reason}
                      </span>
                    </p>
                    <h3 className="mt-1.5 font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
                      {report.subject}
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                      Reported by {report.reporterName} ({report.reporterRole}) · {formatDateTime(report.createdAt)}
                    </p>
                  </div>
                  {report.listingId && (
                    <Link
                      href="/admin/listings"
                      className="inline-flex h-9 items-center rounded-xl border border-border bg-background px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      Review listing{report.listingStatus ? ` (${report.listingStatus.replace('_', ' ')})` : ''}
                    </Link>
                  )}
                </div>

                {report.details && (
                  <p className="mt-3 rounded-xl bg-background px-3.5 py-3 text-[13px] leading-relaxed text-muted-foreground">
                    &ldquo;{report.details}&rdquo;
                  </p>
                )}
                {report.resolutionNote && (
                  <p className="mt-2 text-[12.5px] text-muted-foreground">
                    <span className="font-semibold text-foreground">Resolution note:</span> {report.resolutionNote}
                  </p>
                )}

                {isClosing ? (
                  <div className="mt-4 rounded-xl border border-border bg-background p-4">
                    <label htmlFor={`report-note-${report.id}`} className="text-[12.5px] font-medium text-foreground">
                      Note for the report record (optional)
                    </label>
                    <Input
                      id={`report-note-${report.id}`}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      maxLength={240}
                      placeholder={
                        closing?.status === 'resolved'
                          ? 'e.g. Farmer asked to correct the price and listing was paused.'
                          : 'e.g. Prices verified against market survey; no breach found.'
                      }
                      className="mt-1.5 h-10 text-sm"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant={closing?.status === 'resolved' ? 'default' : 'destructive'}
                        disabled={busy}
                        onClick={() => act(report.id, closing!.status, note)}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                        {closing?.status === 'resolved' ? 'Resolve report' : 'Dismiss report'}
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setClosing(null)} className="h-9 rounded-xl">
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {report.status === 'open' && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => act(report.id, 'reviewing')}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-3.5" />}
                        Start review
                      </Button>
                    )}
                    {['open', 'reviewing'].includes(report.status) && (
                      <>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setClosing({ id: report.id, status: 'resolved' })
                            setNote('')
                          }}
                          className="h-9 rounded-xl"
                        >
                          <Check className="size-4" />
                          Resolve
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => {
                            setClosing({ id: report.id, status: 'dismissed' })
                            setNote('')
                          }}
                          className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                        >
                          <X className="size-4" />
                          Dismiss
                        </Button>
                      </>
                    )}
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
