import { Badge } from '@/components/shared/status-badge'

type Tone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const LISTING: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Pending review', tone: 'warning' },
  active: { label: 'Live', tone: 'success' },
  paused: { label: 'Paused', tone: 'neutral' },
  sold_out: { label: 'Sold out', tone: 'info' },
  rejected: { label: 'Needs changes', tone: 'danger' },
  removed: { label: 'Removed', tone: 'danger' },
}

const REQUEST: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  countered: { label: 'Negotiating', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  rejected: { label: 'Declined', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

const ORDER: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'info' },
  negotiating: { label: 'Negotiating', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'brand' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
}

const REPORT: Record<string, { label: string; tone: Tone }> = {
  open: { label: 'Open', tone: 'warning' },
  reviewing: { label: 'Reviewing', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'success' },
  dismissed: { label: 'Dismissed', tone: 'neutral' },
}

export function ListingStatus({ status }: { status: string }) {
  const meta = LISTING[status] ?? { label: status, tone: 'neutral' as Tone }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export function RequestStatus({ status }: { status: string }) {
  const meta = REQUEST[status] ?? { label: status, tone: 'neutral' as Tone }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export function OrderStatus({ status }: { status: string }) {
  const meta = ORDER[status] ?? { label: status, tone: 'neutral' as Tone }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export function ReportStatus({ status }: { status: string }) {
  const meta = REPORT[status] ?? { label: status, tone: 'neutral' as Tone }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}
