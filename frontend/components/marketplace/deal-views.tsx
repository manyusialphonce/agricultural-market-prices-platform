'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  CalendarClock,
  Check,
  HandCoins,
  Loader2,
  MapPin,
  MessageSquare,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { OrderStatus, RequestStatus } from '@/components/marketplace/status-pill'
import { formatDateTime, formatNumber, formatTZS } from '@/lib/format'
import type { OrderRow, RequestRow } from '@/lib/marketplace'
import {
  cancelRequest,
  respondToCounter,
  respondToRequest,
  updateOrderStatus,
} from '@/app/actions/marketplace'
import { cn } from '@/lib/utils'

type Role = 'buyer' | 'farmer' | 'admin'

const REQUEST_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'countered', label: 'Negotiating' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'closed', label: 'Declined & cancelled' },
] as const

function FilterTabs({
  tabs,
  active,
  onChange,
  counts,
}: {
  tabs: readonly { id: string; label: string }[]
  active: string
  onChange: (id: string) => void
  counts: Record<string, number>
}) {
  return (
    <div role="tablist" aria-label="Filter deals by status" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors',
            active === tab.id
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:text-foreground'
          )}
        >
          {tab.label}
          <span
            className={cn(
              'rounded-full px-1.5 text-[11px] tabular-nums',
              active === tab.id ? 'bg-primary-foreground/20' : 'bg-muted'
            )}
          >
            {counts[tab.id] ?? 0}
          </span>
        </button>
      ))}
    </div>
  )
}

function CounterOfferBox({ request }: { request: RequestRow }) {
  if (request.status !== 'countered' || request.counterPrice == null) return null
  const qty = request.counterQuantity ?? request.quantity
  return (
    <div className="mt-3 rounded-xl border border-info/30 bg-info-soft px-4 py-3">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-info uppercase">
        <HandCoins className="size-3.5" aria-hidden="true" />
        Counter-offer from {request.farmerName}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
        {formatTZS(request.counterPrice)} per {request.unit} × {formatNumber(qty)} {request.unit} ={' '}
        {formatTZS(request.counterPrice * qty)}
      </p>
      {request.counterNote && (
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">&ldquo;{request.counterNote}&rdquo;</p>
      )}
    </div>
  )
}

export function RequestsView({ role, requests }: { role: Role; requests: RequestRow[] }) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('all')
  const [counterFor, setCounterFor] = React.useState<string | null>(null)
  const [counterPrice, setCounterPrice] = React.useState('')
  const [counterQty, setCounterQty] = React.useState('')
  const [counterNote, setCounterNote] = React.useState('')
  const [counterErrors, setCounterErrors] = React.useState<Record<string, string>>({})
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [confirming, setConfirming] = React.useState<string | null>(null)

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: requests.length }
    for (const item of requests) {
      const bucket = ['rejected', 'cancelled'].includes(item.status) ? 'closed' : item.status
      result[bucket] = (result[bucket] ?? 0) + 1
    }
    return result
  }, [requests])

  const visible = requests.filter((item) => {
    if (tab === 'all') return true
    if (tab === 'closed') return ['rejected', 'cancelled'].includes(item.status)
    return item.status === tab
  })

  async function run(id: string, task: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setBusyId(id)
    try {
      const result = await task()
      if (!result.ok) {
        toast.error(result.error ?? 'That action could not be completed.')
        return
      }
      toast.success(success)
      setConfirming(null)
      setCounterFor(null)
      router.refresh()
    } catch (error) {
      console.log('[v0] request action failed:', error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function submitCounter(request: RequestRow) {
    const price = Number(counterPrice)
    const qty = Number(counterQty || request.quantity)
    const errors: Record<string, string> = {}
    if (!(price > 0)) errors.counterPrice = 'Enter your price per unit.'
    if (!(qty > 0)) errors.counterQuantity = 'Enter the quantity you can supply.'
    setCounterErrors(errors)
    if (Object.keys(errors).length > 0) return
    await run(
      request.id,
      () =>
        respondToRequest({
          requestId: request.id,
          action: 'counter',
          counterPrice: price,
          counterQuantity: qty,
          counterNote,
        }),
      'Counter-offer sent to the buyer'
    )
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <p className="font-display text-lg font-bold tracking-tight text-foreground">
          {role === 'farmer' ? 'No purchase requests yet' : role === 'buyer' ? 'You have not sent any requests' : 'No purchase requests on the platform'}
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {role === 'farmer'
            ? 'When a buyer sends a request for one of your listings it will appear here for you to accept, decline or counter.'
            : role === 'buyer'
              ? 'Browse the marketplace and send a purchase request to a farmer to start negotiating.'
              : 'Requests from buyers will appear here as soon as they are submitted.'}
        </p>
        {role === 'buyer' && (
          <Link
            href="/buyer/marketplace"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Browse marketplace
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs tabs={REQUEST_TABS} active={tab} onChange={setTab} counts={counts} />

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          No requests in this view.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((request) => {
            const busy = busyId === request.id
            const counterpart = role === 'farmer' ? request.buyerName : request.farmerName
            const canRespond = role === 'farmer' && request.status === 'pending'
            const canAnswerCounter = role === 'buyer' && request.status === 'countered'
            const canCancel = role === 'buyer' && ['pending', 'countered'].includes(request.status)
            const isCounterOpen = counterFor === request.id

            return (
              <li key={request.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <Image src={request.listingImage} alt={request.listingTitle} fill sizes="56px" className="object-cover" />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11.5px] text-muted-foreground">{request.reference}</span>
                        <RequestStatus status={request.status} />
                      </p>
                      <h3 className="mt-1 font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
                        {request.listingTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                        {role === 'farmer' ? 'Buyer' : 'Farmer'}: <span className="font-medium text-foreground">{counterpart}</span>
                        {role === 'admin' && (
                          <>
                            {' · '}Buyer {request.buyerName} → Farmer {request.farmerName}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    {formatDateTime(request.createdAt)}
                  </p>
                </div>

                <dl className="mt-4 grid gap-3 rounded-xl bg-background p-3.5 text-[13px] sm:grid-cols-3">
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Quantity</dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {formatNumber(request.quantity)} {request.unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">
                      {role === 'farmer' ? 'Buyer offers' : 'Your offer'}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {formatTZS(request.offeredPrice)} <span className="font-normal text-muted-foreground">/ {request.unit}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Offer value</dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {formatTZS(request.offeredPrice * request.quantity)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {request.deliveryMethod === 'delivery' ? 'Delivery requested' : 'Buyer collects'}
                    {request.deliveryNote ? ` · ${request.deliveryNote}` : ''}
                  </span>
                  {request.message && (
                    <span className="inline-flex items-start gap-1.5">
                      <MessageSquare className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      &ldquo;{request.message}&rdquo;
                    </span>
                  )}
                </div>

                <CounterOfferBox request={request} />

                {request.orderReference && request.status === 'accepted' && (
                  <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
                    <Check className="size-4 text-positive" aria-hidden="true" />
                    Converted to order{' '}
                    <span className="font-mono text-[12px] font-semibold text-foreground">{request.orderReference}</span>
                    <Link
                      href={role === 'farmer' ? '/farmer/orders' : role === 'buyer' ? '/buyer/orders' : '/admin/orders'}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      View order
                    </Link>
                  </p>
                )}

                {(canRespond || canAnswerCounter || canCancel) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {canRespond && (
                      <>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(request.id, () => respondToRequest({ requestId: request.id, action: 'accept' }), 'Request accepted — an order has been created')
                          }
                          className="h-9 rounded-xl"
                        >
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                          Accept offer
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setCounterFor(isCounterOpen ? null : request.id)
                            setCounterPrice(String(request.counterPrice ?? Math.round(request.offeredPrice * 1.05)))
                            setCounterQty(String(request.quantity))
                            setCounterNote('')
                            setCounterErrors({})
                          }}
                          className="h-9 rounded-xl"
                        >
                          <HandCoins className="size-4" />
                          {isCounterOpen ? 'Close counter-offer' : 'Counter-offer'}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() =>
                            run(request.id, () => respondToRequest({ requestId: request.id, action: 'reject' }), 'Request declined')
                          }
                          className="h-9 rounded-xl"
                        >
                          <X className="size-4" />
                          Decline
                        </Button>
                      </>
                    )}

                    {canAnswerCounter && (
                      <>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(request.id, () => respondToCounter({ requestId: request.id, action: 'accept' }), 'Counter-offer accepted — an order has been created')
                          }
                          className="h-9 rounded-xl"
                        >
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                          Accept counter-offer
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() =>
                            run(request.id, () => respondToCounter({ requestId: request.id, action: 'reject' }), 'Counter-offer declined')
                          }
                          className="h-9 rounded-xl"
                        >
                          <X className="size-4" />
                          Decline counter-offer
                        </Button>
                      </>
                    )}

                    {canCancel &&
                      (confirming === request.id ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[13px] text-muted-foreground">Cancel this request?</span>
                          <Button
                            type="button"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => run(request.id, () => cancelRequest(request.id), 'Request cancelled')}
                            className="h-9 rounded-xl"
                          >
                            Yes, cancel
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => setConfirming(null)} className="h-9 rounded-xl">
                            Keep it
                          </Button>
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setConfirming(request.id)}
                          className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                        >
                          Withdraw request
                        </Button>
                      ))}
                  </div>
                )}

                {isCounterOpen && (
                  <div className="mt-4 rounded-xl border border-border bg-background p-4">
                    <h4 className="font-display text-sm font-bold text-foreground">Send a counter-offer</h4>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`counter-price-${request.id}`} className="text-[12.5px] font-medium text-foreground">
                          Price per {request.unit} (TZS)
                        </label>
                        <Input
                          id={`counter-price-${request.id}`}
                          type="number"
                          min={1}
                          step="any"
                          inputMode="decimal"
                          value={counterPrice}
                          onChange={(event) => setCounterPrice(event.target.value)}
                          aria-invalid={Boolean(counterErrors.counterPrice) || undefined}
                          className="mt-1 h-10 text-sm"
                        />
                        {counterErrors.counterPrice && (
                          <p role="alert" className="mt-1 text-xs text-destructive">
                            {counterErrors.counterPrice}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor={`counter-qty-${request.id}`} className="text-[12.5px] font-medium text-foreground">
                          Quantity you can supply ({request.unit})
                        </label>
                        <Input
                          id={`counter-qty-${request.id}`}
                          type="number"
                          min={1}
                          step="any"
                          inputMode="decimal"
                          value={counterQty}
                          onChange={(event) => setCounterQty(event.target.value)}
                          aria-invalid={Boolean(counterErrors.counterQuantity) || undefined}
                          className="mt-1 h-10 text-sm"
                        />
                        {counterErrors.counterQuantity && (
                          <p role="alert" className="mt-1 text-xs text-destructive">
                            {counterErrors.counterQuantity}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <label htmlFor={`counter-note-${request.id}`} className="text-[12.5px] font-medium text-foreground">
                        Note to the buyer (optional)
                      </label>
                      <Textarea
                        id={`counter-note-${request.id}`}
                        rows={2}
                        maxLength={300}
                        value={counterNote}
                        onChange={(event) => setCounterNote(event.target.value)}
                        placeholder="e.g. I can do this price if you collect from the farm."
                        className="mt-1 text-sm"
                      />
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => submitCounter(request)}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <HandCoins className="size-4" />}
                        Send counter-offer
                      </Button>
                      <Button type="button" variant="ghost" onClick={() => setCounterFor(null)} className="h-9 rounded-xl">
                        Cancel
                      </Button>
                    </div>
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

const ORDER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
] as const

export function OrdersView({ role, orders }: { role: Role; orders: OrderRow[] }) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('all')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = React.useState<string | null>(null)

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: orders.length }
    for (const item of orders) result[item.status] = (result[item.status] ?? 0) + 1
    return result
  }, [orders])

  const visible = orders.filter((item) => (tab === 'all' ? true : item.status === tab))

  async function act(orderId: string, action: 'confirm' | 'complete' | 'cancel', success: string) {
    setBusyId(orderId)
    try {
      const result = await updateOrderStatus({ orderId, action })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(success)
      setConfirmCancel(null)
      router.refresh()
    } catch (error) {
      console.log('[v0] order action failed:', error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <p className="font-display text-lg font-bold tracking-tight text-foreground">No orders yet</p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {role === 'farmer'
            ? 'Orders are created automatically when you accept a buyer request or a buyer accepts your counter-offer.'
            : role === 'buyer'
              ? 'Once a farmer accepts your purchase request, the order appears here so you can confirm and track it.'
              : 'Orders appear here once buyers and farmers agree on a purchase request.'}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <FilterTabs tabs={ORDER_TABS} active={tab} onChange={setTab} counts={counts} />
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          No orders in this view.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((order) => {
            const busy = busyId === order.id
            const isBuyer = role === 'buyer'
            const isFarmer = role === 'farmer'
            const counterpart = isBuyer ? order.farmerName : order.buyerName

            return (
              <li key={order.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <Image src={order.listingImage} alt={order.listingTitle} fill sizes="56px" className="object-cover" />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11.5px] text-muted-foreground">{order.reference}</span>
                        <OrderStatus status={order.status} />
                      </p>
                      <h3 className="mt-1 font-display text-[15px] leading-snug font-bold tracking-tight text-foreground">
                        {order.listingTitle}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                        {isBuyer ? 'Farmer' : isFarmer ? 'Buyer' : 'Parties'}:{' '}
                        <span className="font-medium text-foreground">
                          {role === 'admin' ? `${order.buyerName} → ${order.farmerName}` : counterpart}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="text-[12px] text-muted-foreground">Placed {formatDateTime(order.createdAt)}</p>
                </div>

                <dl className="mt-4 grid gap-3 rounded-xl bg-background p-3.5 text-[13px] sm:grid-cols-4">
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Quantity</dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {formatNumber(order.quantity)} {order.unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Agreed price</dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {formatTZS(order.unitPrice)} <span className="font-normal text-muted-foreground">/ {order.unit}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Order value</dt>
                    <dd className="mt-0.5 font-semibold text-foreground tabular-nums">{formatTZS(order.total)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] tracking-wide text-muted-foreground uppercase">Fulfilment</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {order.deliveryMethod === 'delivery' ? 'Delivery' : 'Collection'}
                    </dd>
                  </div>
                </dl>

                {order.deliveryNote && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-[12.5px] text-muted-foreground">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {order.deliveryNote}
                  </p>
                )}

                {order.events.length > 0 && (
                  <ol className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                    {order.events.map((event) => (
                      <li key={event.id} className="flex items-start gap-2.5 text-[12.5px]">
                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                        <span className="text-muted-foreground">
                          <span className="font-medium text-foreground">{event.title}</span> · {formatDateTime(event.createdAt)}
                          {event.note && <span className="block">{event.note}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                {role !== 'admin' && ['accepted', 'confirmed'].includes(order.status) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {order.status === 'accepted' && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => act(order.id, 'confirm', 'Order confirmed')}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                        Confirm order
                      </Button>
                    )}
                    {order.status === 'confirmed' && isFarmer && (
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => act(order.id, 'complete', 'Order marked as completed')}
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                        Mark as completed
                      </Button>
                    )}
                    {order.status === 'confirmed' && isBuyer && (
                      <p className="text-[12.5px] text-muted-foreground">
                        Waiting for the farmer to hand over the produce and mark this order completed.
                      </p>
                    )}
                    {confirmCancel === order.id ? (
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="text-[13px] text-muted-foreground">Cancel this order?</span>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() => act(order.id, 'cancel', 'Order cancelled')}
                          className="h-9 rounded-xl"
                        >
                          Yes, cancel order
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setConfirmCancel(null)} className="h-9 rounded-xl">
                          Keep order
                        </Button>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => setConfirmCancel(order.id)}
                        className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                      >
                        Cancel order
                      </Button>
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
