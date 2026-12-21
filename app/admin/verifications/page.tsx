'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  Check,
  ClipboardCheck,
  Clock,
  History,
  Info,
  MapPin,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Pagination,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Badge, TrendBadge, VerificationBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  VERIFICATION_HISTORY,
  getCommodity,
  getMarket,
  getMarketQuotes,
  getPendingRecords,
  getRegion,
  type PriceType,
  type VerificationHistoryItem,
} from '@/lib/data'
import { formatDate, formatPct, formatTime, formatTimeAgo, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

const HISTORY_PAGE_SIZE = 6

type PendingRecord = ReturnType<typeof getPendingRecords>[number]

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
}

export default function AdminVerificationsPage() {
  const [pending, setPending] = React.useState<PendingRecord[]>(() => getPendingRecords())
  const [history, setHistory] = React.useState<VerificationHistoryItem[]>(() => [
    ...VERIFICATION_HISTORY,
  ])
  const [selectedId, setSelectedId] = React.useState<string | null>(
    () => getPendingRecords()[0]?.id ?? null
  )
  const [note, setNote] = React.useState('')
  const [noteError, setNoteError] = React.useState<string | null>(null)
  const [historyPage, setHistoryPage] = React.useState(1)

  const selected = pending.find((record) => record.id === selectedId) ?? null

  React.useEffect(() => {
    setNote('')
    setNoteError(null)
  }, [selectedId])

  const verifiedCount = history.filter((item) => item.action === 'verified').length
  const rejectedCount = history.filter((item) => item.action === 'rejected').length

  const quote = selected
    ? getMarketQuotes(selected.commodityId, selected.priceType, 'latest').find(
        (item) => item.market.id === selected.marketId
      )
    : undefined

  const range = quote ? { low: quote.low30, high: quote.high30, mid: (quote.low30 + quote.high30) / 2 } : null
  const deviationPct = range && range.mid ? ((selected?.price ?? 0) - range.mid) / range.mid * 100 : 0
  const outsideRange = range ? (selected?.price ?? 0) > range.high || (selected?.price ?? 0) < range.low : false

  // Visual position of the submitted price between the 30-day low and high.
  const domain = range && selected
    ? (() => {
        const min = Math.min(range.low, selected.price)
        const max = Math.max(range.high, selected.price)
        const pad = Math.max(1, (max - min) * 0.18)
        return { min: min - pad, max: max + pad }
      })()
    : null
  const positionOf = (value: number) =>
    domain && domain.max > domain.min
      ? Math.min(100, Math.max(0, ((value - domain.min) / (domain.max - domain.min)) * 100))
      : 0

  const sortedHistory = React.useMemo(
    () =>
      [...history].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    [history]
  )
  const historyPageCount = Math.max(1, Math.ceil(sortedHistory.length / HISTORY_PAGE_SIZE))
  const safeHistoryPage = Math.min(historyPage, historyPageCount)
  const pagedHistory = sortedHistory.slice(
    (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
    safeHistoryPage * HISTORY_PAGE_SIZE
  )

  function selectNext(remaining: PendingRecord[]) {
    setSelectedId(remaining[0]?.id ?? null)
  }

  function handleVerify() {
    if (!selected) return
    const item: VerificationHistoryItem = {
      id: `v-${Date.now()}`,
      commodityId: selected.commodityId,
      marketId: selected.marketId,
      priceType: selected.priceType as PriceType,
      price: selected.price,
      action: 'verified',
      by: 'Grace Mushi',
      at: new Date().toISOString(),
      note: note.trim() || undefined,
    }
    const remaining = pending.filter((record) => record.id !== selected.id)
    setHistory((prev) => [item, ...prev])
    setPending(remaining)
    selectNext(remaining)
    setHistoryPage(1)
    toast.success(
      `${selected.commodity.name} price at ${selected.market.name} verified and ready to publish`
    )
  }

  function handleReject() {
    if (!selected) return
    if (note.trim().length < 5) {
      setNoteError('Add a short reason so the submitter knows what to correct (at least 5 characters).')
      return
    }
    const item: VerificationHistoryItem = {
      id: `v-${Date.now()}`,
      commodityId: selected.commodityId,
      marketId: selected.marketId,
      priceType: selected.priceType as PriceType,
      price: selected.price,
      action: 'rejected',
      by: 'Grace Mushi',
      at: new Date().toISOString(),
      note: note.trim(),
    }
    const remaining = pending.filter((record) => record.id !== selected.id)
    setHistory((prev) => [item, ...prev])
    setPending(remaining)
    selectNext(remaining)
    setHistoryPage(1)
    toast(`${selected.commodity.name} submission at ${selected.market.name} rejected`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Quality assurance"
        title="Price Verification"
        description="Review pending price submissions against recent price ranges, then verify accurate records or reject submissions that need to be re-collected."
        actions={
          <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              Submit <span aria-hidden="true">→</span>
            </span>
            <span className="text-foreground">Review</span>
            <span aria-hidden="true">→</span>
            <span>Verify / Reject</span>
            <span aria-hidden="true">→</span>
            <span>Publish</span>
          </span>
        }
      />

      <DemoNotice>
        Verification decisions update the demo review queue in this browser session only. Pending
        submissions are drawn from the sample price dataset.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Pending submissions"
          value={pending.length}
          hint="Waiting for a verifier decision"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Records verified"
          value={verifiedCount}
          hint="In this review history"
          icon={ShieldCheck}
          tone="brand"
        />
        <StatCard
          label="Submissions rejected"
          value={rejectedCount}
          hint="Sent back for re-survey"
          icon={XCircle}
          tone="neutral"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Queue */}
        <div className="min-w-0 lg:col-span-5">
          <Panel className="flex h-full flex-col">
            <PanelHeader
              icon={ClipboardCheck}
              title="Pending submissions"
              description="Select a submission to review"
              action={<Badge tone="warning">{pending.length} pending</Badge>}
            />
            <PanelBody className="flex-1 pt-2">
              {pending.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="Queue is clear"
                  description="Every pending price submission has been reviewed. New submissions will appear here."
                  className="py-10"
                />
              ) : (
                <ul className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
                  {pending.map((record) => {
                    const active = record.id === selectedId
                    return (
                      <li key={record.id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedId(record.id)}
                          className={cn(
                            'w-full rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                            active
                              ? 'border-primary/40 bg-brand-soft'
                              : 'border-border bg-background hover:bg-muted/50'
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-foreground">
                                {record.commodity.name} · {record.market.name}
                              </p>
                              <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                <MapPin className="size-3" aria-hidden="true" />
                                {record.regionName} · {record.market.district}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-display text-[14px] font-extrabold text-foreground tabular-nums">
                                {formatTZS(record.price)}
                              </p>
                              <p className="text-[11px] text-muted-foreground capitalize">
                                {record.priceType}
                              </p>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge tone="warning" icon={Clock}>
                              Pending review
                            </Badge>
                            <span className="text-[11.5px] text-muted-foreground">
                              {formatTimeAgo(record.observedAt)} · {record.source}
                            </span>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </PanelBody>
            <PanelFooter>
              <span className="text-xs text-muted-foreground">
                {pending.length} submission{pending.length === 1 ? '' : 's'} awaiting review
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {selected ? `1 selected` : 'None selected'}
              </span>
            </PanelFooter>
          </Panel>
        </div>

        {/* Review panel */}
        <div className="min-w-0 lg:col-span-7">
          <Panel className="flex h-full flex-col">
            {selected ? (
              <>
                <PanelHeader
                  icon={ShieldCheck}
                  title={`${selected.commodity.name} · ${selected.market.name}`}
                  description={`Submitted via ${selected.source} · observed ${formatDate(selected.observedAt)}, ${formatTime(selected.observedAt)} EAT`}
                  action={<VerificationBadge status="pending" />}
                />
                <PanelBody className="flex flex-1 flex-col gap-5 pt-3">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-background p-4 sm:col-span-1">
                      <p className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                        Submitted price
                      </p>
                      <p className="mt-1.5 font-display text-2xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                        {formatTZS(selected.price)}
                      </p>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        per {selected.unit} · {selected.priceType}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                      <p className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                        Latest verified
                      </p>
                      <p className="mt-1.5 font-display text-xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                        {formatTZS(quote?.price ?? 0)}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <TrendBadge value={quote?.changePct ?? 0} />
                        <span className="text-[11px] text-muted-foreground">7-day</span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-4">
                      <p className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                        30-day verified range
                      </p>
                      <p className="mt-1.5 text-[13.5px] leading-tight font-semibold text-foreground tabular-nums">
                        {range ? `${formatTZS(range.low)} – ${formatTZS(range.high)}` : '—'}
                      </p>
                      <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                        Submitted is{' '}
                        <span
                          className={cn(
                            'font-semibold tabular-nums',
                            outsideRange ? 'text-destructive' : 'text-positive'
                          )}
                        >
                          {formatPct(deviationPct)} {deviationPct >= 0 ? 'above' : 'below'} the range midpoint
                        </span>
                      </p>
                    </div>
                  </div>

                  {range && domain && (
                    <div className="rounded-xl border border-border bg-muted/40 px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-foreground">
                          Price position against the 30-day verified range
                        </p>
                        <Badge tone={outsideRange ? 'warning' : 'success'}>
                          {outsideRange ? 'Outside expected range' : 'Within expected range'}
                        </Badge>
                      </div>
                      <div className="relative mt-9 mb-1 h-2 w-full rounded-full bg-muted">
                        <span
                          className="absolute top-0 h-2 rounded-full bg-brand-accent/30"
                          style={{
                            left: `${positionOf(range.low)}%`,
                            width: `${Math.max(2, positionOf(range.high) - positionOf(range.low))}%`,
                          }}
                          aria-hidden="true"
                        />
                        <span
                          className={cn(
                            'absolute -top-1.5 h-5 w-1.5 -translate-x-1/2 rounded-full',
                            outsideRange ? 'bg-destructive' : 'bg-primary'
                          )}
                          style={{ left: `${positionOf(selected.price)}%` }}
                          aria-hidden="true"
                        />
                        <span
                          className="absolute -top-6 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap text-foreground tabular-nums"
                          style={{
                            left: `${Math.min(86, Math.max(14, positionOf(selected.price)))}%`,
                          }}
                        >
                          Submitted {formatTZS(selected.price)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground tabular-nums">
                        <span>30-day low {formatTZS(range.low)}</span>
                        <span>30-day high {formatTZS(range.high)}</span>
                      </div>
                      {outsideRange && (
                        <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          This price falls outside the range recorded in the last 30 days. Confirm
                          the unit and market with the submitter before verifying.
                        </p>
                      )}
                    </div>
                  )}

                  <dl className="grid gap-x-6 gap-y-3 border-t border-border pt-4 text-[13px] sm:grid-cols-2">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Commodity</dt>
                      <dd className="font-medium text-foreground">
                        {selected.commodity.name} ({selected.commodity.localName})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Measurement unit</dt>
                      <dd className="font-medium text-foreground">{selected.unit}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Price type</dt>
                      <dd className="font-medium text-foreground capitalize">{selected.priceType}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Market type</dt>
                      <dd className="font-medium text-foreground capitalize">{selected.market.type}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Region · district</dt>
                      <dd className="font-medium text-foreground">
                        {selected.regionName} · {selected.market.district}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Data source</dt>
                      <dd className="font-medium text-foreground">{selected.source}</dd>
                    </div>
                    {selected.note && (
                      <div className="sm:col-span-2">
                        <dt className="text-muted-foreground">Submitter note</dt>
                        <dd className="mt-1 rounded-lg border border-border bg-background px-3 py-2 text-foreground">
                          {selected.note}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="verification-note" className="text-[13px] font-medium text-foreground">
                      Verification notes
                    </label>
                    <Textarea
                      id="verification-note"
                      rows={3}
                      value={note}
                      onChange={(event) => {
                        setNote(event.target.value)
                        if (noteError) setNoteError(null)
                      }}
                      placeholder="Optional when verifying. Required when rejecting — explain what is wrong and what should be re-checked."
                      aria-invalid={Boolean(noteError) || undefined}
                      aria-describedby={noteError ? 'verification-note-error' : 'verification-note-hint'}
                      className="text-sm"
                    />
                    {noteError ? (
                      <p id="verification-note-error" role="alert" className="text-xs text-destructive">
                        {noteError}
                      </p>
                    ) : (
                      <p id="verification-note-hint" className="text-[11.5px] text-muted-foreground">
                        Notes are saved with the verification history for this session.
                      </p>
                    )}
                  </div>
                </PanelBody>
                <PanelFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleReject}
                    className="h-9 rounded-xl px-3.5 text-[13px]"
                  >
                    <XCircle className="size-4" aria-hidden="true" />
                    Reject submission
                  </Button>
                  <Button
                    type="button"
                    onClick={handleVerify}
                    className="h-9 rounded-xl px-4 text-[13px]"
                  >
                    <Check className="size-4" aria-hidden="true" />
                    Verify record
                  </Button>
                </PanelFooter>
              </>
            ) : (
              <EmptyState
                icon={ShieldCheck}
                title={pending.length === 0 ? 'Nothing left to review' : 'Select a submission to review'}
                description={
                  pending.length === 0
                    ? 'All pending price submissions have been verified or rejected. Their decisions are recorded below.'
                    : 'Choose a pending submission from the queue to compare it with recent prices and record a decision.'
                }
                className="py-16"
              />
            )}
          </Panel>
        </div>
      </div>

      {/* Verification history */}
      <Panel>
        <PanelHeader
          icon={History}
          title="Verification history"
          description="Recent verify and reject decisions, newest first"
          action={<Badge tone="neutral">{history.length} decisions</Badge>}
        />
        {sortedHistory.length === 0 ? (
          <EmptyState
            icon={History}
            title="No verification decisions yet"
            description="Decisions you make will be recorded here."
          />
        ) : (
          <>
            <div className="mt-3 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {['Commodity', 'Market', 'Type', 'Price', 'Decision', 'Reviewed by', 'When', 'Notes'].map(
                      (heading, index) => (
                        <th
                          key={heading}
                          scope="col"
                          className={cn(
                            'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                            index === 0 ? 'pr-3 pl-5' : index === 7 ? 'pr-5 pl-3' : 'px-3',
                            index === 3 && 'text-right'
                          )}
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedHistory.map((item) => {
                    const commodity = getCommodity(item.commodityId)
                    const market = getMarket(item.marketId)
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-muted/40">
                        <td className="py-3 pr-3 pl-5">
                          <p className="text-[13px] font-semibold whitespace-nowrap text-foreground">
                            {commodity?.name}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            per {commodity?.unit}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                            {market?.name}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {market ? getRegion(market.regionId)?.name : ''}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-[13px] text-muted-foreground capitalize">
                          {item.priceType}
                        </td>
                        <td className="px-3 py-3 text-right text-[13px] font-semibold whitespace-nowrap text-foreground tabular-nums">
                          {formatTZS(item.price)}
                        </td>
                        <td className="px-3 py-3">
                          {item.action === 'verified' ? (
                            <Badge tone="success" icon={ShieldCheck}>
                              Verified
                            </Badge>
                          ) : (
                            <Badge tone="danger" icon={XCircle}>
                              Rejected
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted font-display text-[10.5px] font-bold text-muted-foreground">
                              {initialsOf(item.by)}
                            </span>
                            <span className="text-[13px] whitespace-nowrap text-foreground">{item.by}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] whitespace-nowrap text-foreground">{formatDate(item.at)}</p>
                          <p className="text-[11.5px] text-muted-foreground">{formatTime(item.at)} EAT</p>
                        </td>
                        <td className="py-3 pr-5 pl-3">
                          <p className="max-w-[240px] text-[12.5px] leading-relaxed text-muted-foreground">
                            {item.note ?? <span className="italic">No note recorded</span>}
                          </p>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-5 py-3.5">
              <Pagination
                page={safeHistoryPage}
                pageCount={historyPageCount}
                onPageChange={setHistoryPage}
                totalItems={sortedHistory.length}
                pageSize={HISTORY_PAGE_SIZE}
              />
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}
