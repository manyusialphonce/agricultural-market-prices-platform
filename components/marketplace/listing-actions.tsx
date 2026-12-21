'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Flag, HandCoins, Heart, Loader2, MessageSquare, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { reportListing, sendMessage, submitPurchaseRequest, toggleFavorite, trackListingView } from '@/app/actions/marketplace'
import { formatNumber, formatTZS } from '@/lib/format'
import type { ListingSummary } from '@/lib/marketplace'
import { cn } from '@/lib/utils'

type Panel = 'request' | 'message' | 'report' | null

const REPORT_REASONS = [
  'Misleading description',
  'Suspicious pricing',
  'Prohibited or unsafe produce',
  'Fake or duplicate listing',
  'Other',
]

export function ListingActions({
  listing,
  initialFavorite,
}: {
  listing: ListingSummary
  initialFavorite: boolean
}) {
  const router = useRouter()
  const [favorite, setFavorite] = React.useState(initialFavorite)
  const [favoriting, setFavoriting] = React.useState(false)
  const [panel, setPanel] = React.useState<Panel>(null)

  const [quantity, setQuantity] = React.useState(String(listing.minOrderQty))
  const [offeredPrice, setOfferedPrice] = React.useState(String(Math.round(listing.pricePerUnit)))
  const [deliveryMethod, setDeliveryMethod] = React.useState('collection')
  const [deliveryNote, setDeliveryNote] = React.useState('')
  const [requestMessage, setRequestMessage] = React.useState('')
  const [requestErrors, setRequestErrors] = React.useState<Record<string, string>>({})
  const [submittingRequest, setSubmittingRequest] = React.useState(false)
  const [lastRequest, setLastRequest] = React.useState<{ reference: string } | null>(null)

  const [messageBody, setMessageBody] = React.useState('')
  const [sendingMessage, setSendingMessage] = React.useState(false)

  const [reportReason, setReportReason] = React.useState(REPORT_REASONS[0])
  const [reportDetails, setReportDetails] = React.useState('')
  const [sendingReport, setSendingReport] = React.useState(false)
  const [reported, setReported] = React.useState(false)

  const tracked = React.useRef(false)
  React.useEffect(() => {
    if (tracked.current) return
    tracked.current = true
    void trackListingView(listing.id)
  }, [listing.id])

  const available = listing.quantity
  const canRequest = listing.status === 'active' && available > 0
  const qtyNumber = Number(quantity)
  const priceNumber = Number(offeredPrice)
  const total = Number.isFinite(qtyNumber) && Number.isFinite(priceNumber) ? qtyNumber * priceNumber : 0

  async function handleFavorite() {
    setFavoriting(true)
    const optimistic = !favorite
    setFavorite(optimistic)
    try {
      const result = await toggleFavorite(listing.id)
      if (!result.ok) {
        setFavorite(!optimistic)
        toast.error(result.error)
        return
      }
      setFavorite(result.data.favorite)
      toast.success(result.data.favorite ? 'Saved to your favorites' : 'Removed from favorites')
      router.refresh()
    } catch (error) {
      console.log('[v0] favorite toggle failed:', error)
      setFavorite(!optimistic)
      toast.error('We could not update your favorites.')
    } finally {
      setFavoriting(false)
    }
  }

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Record<string, string> = {}
    if (!(qtyNumber > 0)) errors.quantity = 'Enter the quantity you want to buy.'
    else if (qtyNumber < listing.minOrderQty)
      errors.quantity = `Minimum order for this listing is ${formatNumber(listing.minOrderQty)} ${listing.unit}.`
    else if (qtyNumber > available) errors.quantity = `Only ${formatNumber(available)} ${listing.unit} is available.`
    if (!(priceNumber > 0)) errors.offeredPrice = 'Enter your offered price per unit.'
    setRequestErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmittingRequest(true)
    try {
      const result = await submitPurchaseRequest({
        listingId: listing.id,
        quantity: qtyNumber,
        offeredPrice: priceNumber,
        deliveryMethod,
        deliveryNote,
        message: requestMessage,
      })
      if (!result.ok) {
        setRequestErrors({ ...(result.fieldErrors ?? {}), form: result.error })
        toast.error(result.error)
        return
      }
      setLastRequest({ reference: result.data.reference })
      toast.success('Purchase request sent to the farmer')
      setPanel(null)
      router.refresh()
    } catch (error) {
      console.log('[v0] purchase request failed:', error)
      setRequestErrors({ form: 'Your request could not be sent. Please try again.' })
    } finally {
      setSubmittingRequest(false)
    }
  }

  async function submitMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!messageBody.trim()) return
    setSendingMessage(true)
    try {
      const result = await sendMessage({
        recipientId: listing.farmerId,
        listingId: listing.id,
        body: messageBody,
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`Message sent to ${listing.farmerName}`)
      setMessageBody('')
      setPanel(null)
      router.refresh()
    } catch (error) {
      console.log('[v0] message failed:', error)
      toast.error('Your message could not be sent. Please try again.')
    } finally {
      setSendingMessage(false)
    }
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSendingReport(true)
    try {
      const result = await reportListing({ listingId: listing.id, reason: reportReason, details: reportDetails })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setReported(true)
      setReportDetails('')
      setPanel(null)
      toast.success('Report submitted for administrator review')
    } catch (error) {
      console.log('[v0] report failed:', error)
      toast.error('Your report could not be sent. Please try again.')
    } finally {
      setSendingReport(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {lastRequest && (
        <p role="status" className="rounded-xl border border-positive/30 bg-positive-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-positive">
          Request <span className="font-mono font-semibold">{lastRequest.reference}</span> was sent to{' '}
          {listing.farmerName}. Track it under{' '}
          <a href="/buyer/requests" className="font-semibold underline underline-offset-4">
            Purchase Requests
          </a>
          .
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!canRequest}
          onClick={() => setPanel(panel === 'request' ? null : 'request')}
          aria-expanded={panel === 'request'}
          className="h-11 flex-1 rounded-xl text-[15px]"
        >
          <HandCoins className="size-4" aria-hidden="true" />
          {canRequest ? 'Send purchase request' : 'Not available'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setPanel(panel === 'message' ? null : 'message')}
          aria-expanded={panel === 'message'}
          className="h-11 rounded-xl"
        >
          <MessageSquare className="size-4" aria-hidden="true" />
          Message farmer
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleFavorite}
          disabled={favoriting}
          aria-pressed={favorite}
          aria-label={favorite ? 'Remove from favorites' : 'Save to favorites'}
          className={cn('h-11 rounded-xl', favorite && 'border-primary text-primary')}
        >
          {favoriting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Heart className={cn('size-4', favorite && 'fill-current')} aria-hidden="true" />
          )}
          {favorite ? 'Saved' : 'Save'}
        </Button>
      </div>

      {panel === 'request' && canRequest && (
        <form onSubmit={submitRequest} noValidate className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Purchase request</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {listing.farmerName} will accept, decline or send a counter-offer. An order is created automatically once both
            sides agree.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="request-quantity" className="text-[12.5px] font-medium text-foreground">
                Quantity ({listing.unit})
              </label>
              <Input
                id="request-quantity"
                type="number"
                min={listing.minOrderQty}
                max={available}
                step="any"
                inputMode="decimal"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value)
                  if (requestErrors.quantity) setRequestErrors((prev) => ({ ...prev, quantity: '' }))
                }}
                aria-invalid={Boolean(requestErrors.quantity) || undefined}
                className="mt-1 h-10 text-sm"
              />
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Min {formatNumber(listing.minOrderQty)} · {formatNumber(available)} available
              </p>
              {requestErrors.quantity && (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {requestErrors.quantity}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="request-price" className="text-[12.5px] font-medium text-foreground">
                Your offer per {listing.unit} (TZS)
              </label>
              <Input
                id="request-price"
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                value={offeredPrice}
                onChange={(event) => {
                  setOfferedPrice(event.target.value)
                  if (requestErrors.offeredPrice) setRequestErrors((prev) => ({ ...prev, offeredPrice: '' }))
                }}
                aria-invalid={Boolean(requestErrors.offeredPrice) || undefined}
                className="mt-1 h-10 text-sm"
              />
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Asking price {formatTZS(listing.pricePerUnit)}
              </p>
              {requestErrors.offeredPrice && (
                <p role="alert" className="mt-1 text-xs text-destructive">
                  {requestErrors.offeredPrice}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="request-delivery" className="text-[12.5px] font-medium text-foreground">
                Fulfilment
              </label>
              <NativeSelect
                id="request-delivery"
                value={deliveryMethod}
                onChange={(event) => setDeliveryMethod(event.target.value)}
                className="mt-1 h-10"
              >
                <option value="collection">I will collect from the farmer</option>
                <option value="delivery">Arrange delivery to me</option>
              </NativeSelect>
            </div>
            <div>
              <label htmlFor="request-delivery-note" className="text-[12.5px] font-medium text-foreground">
                Delivery or collection details (optional)
              </label>
              <Input
                id="request-delivery-note"
                value={deliveryNote}
                onChange={(event) => setDeliveryNote(event.target.value)}
                maxLength={240}
                placeholder="e.g. Collect on Saturday from Kiyowela"
                className="mt-1 h-10 text-sm"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="request-message" className="text-[12.5px] font-medium text-foreground">
              Message to the farmer (optional)
            </label>
            <Textarea
              id="request-message"
              rows={2}
              maxLength={600}
              value={requestMessage}
              onChange={(event) => setRequestMessage(event.target.value)}
              placeholder="Any quality, packaging or timing requirements…"
              className="mt-1 text-sm"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background px-3.5 py-3">
            <p className="text-[13px] text-muted-foreground">
              Offer value{' '}
              <span className="font-display text-base font-bold text-foreground tabular-nums">{formatTZS(Math.round(total))}</span>
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setPanel(null)} className="h-10 rounded-xl">
                Cancel
              </Button>
              <Button type="submit" disabled={submittingRequest} className="h-10 rounded-xl">
                {submittingRequest ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Send request
              </Button>
            </div>
          </div>
          {requestErrors.form && (
            <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] text-destructive">
              {requestErrors.form}
            </p>
          )}
        </form>
      )}

      {panel === 'message' && (
        <form onSubmit={submitMessage} className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Message {listing.farmerName}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Ask about quality, packaging, availability or collection arrangements. Messages stay in your inbox.
          </p>
          <label htmlFor="listing-message" className="sr-only">
            Message
          </label>
          <Textarea
            id="listing-message"
            rows={3}
            maxLength={1000}
            value={messageBody}
            onChange={(event) => setMessageBody(event.target.value)}
            placeholder={`Hello ${listing.farmerName.split(' ')[0]}, is this ${listing.commodityName.toLowerCase()} still available?`}
            className="mt-3 text-sm"
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPanel(null)} className="h-10 rounded-xl">
              Cancel
            </Button>
            <Button type="submit" disabled={sendingMessage || !messageBody.trim()} className="h-10 rounded-xl">
              {sendingMessage ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send message
            </Button>
          </div>
        </form>
      )}

      {panel === 'report' && (
        <form onSubmit={submitReport} className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">Report this listing</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Tell our moderation team if something looks wrong. Reports are reviewed by an administrator.
          </p>
          <div className="mt-3">
            <label htmlFor="report-reason" className="text-[12.5px] font-medium text-foreground">
              Reason
            </label>
            <NativeSelect
              id="report-reason"
              value={reportReason}
              onChange={(event) => setReportReason(event.target.value)}
              className="mt-1 h-10"
            >
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="mt-3">
            <label htmlFor="report-details" className="text-[12.5px] font-medium text-foreground">
              Details (optional)
            </label>
            <Textarea
              id="report-details"
              rows={2}
              maxLength={600}
              value={reportDetails}
              onChange={(event) => setReportDetails(event.target.value)}
              placeholder="What should the moderation team check?"
              className="mt-1 text-sm"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPanel(null)} className="h-10 rounded-xl">
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={sendingReport} className="h-10 rounded-xl">
              {sendingReport ? <Loader2 className="size-4 animate-spin" /> : <Flag className="size-4" />}
              Submit report
            </Button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <p className="text-[12px] text-muted-foreground">
          {reported ? 'Thanks — your report is with the moderation team.' : 'Something wrong with this listing?'}
        </p>
        <button
          type="button"
          onClick={() => setPanel(panel === 'report' ? null : 'report')}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-destructive"
        >
          <Flag className="size-3.5" aria-hidden="true" />
          Report listing
        </button>
      </div>
    </div>
  )
}
