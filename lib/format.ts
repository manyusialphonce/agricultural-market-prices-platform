import { DEMO_NOW } from './data'

const TZ = 'Africa/Dar_es_Salaam'

export function formatTZS(value: number, options?: { compact?: boolean; decimals?: number }) {
  const { compact = false, decimals = 0 } = options ?? {}
  if (compact) {
    if (Math.abs(value) >= 1_000_000) return `TZS ${(value / 1_000_000).toFixed(1)}M`
    if (Math.abs(value) >= 10_000) return `TZS ${(value / 1_000).toFixed(0)}K`
  }
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `TZS ${formatted}`
}

export function formatNumber(value: number, decimals = 0) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatPct(value: number, decimals = 1, withSign = true) {
  const sign = value > 0 && withSign ? '+' : value < 0 ? '−' : ''
  return `${sign}${Math.abs(value).toFixed(decimals)}%`
}

export function toNumber(value: string | number) {
  if (typeof value === 'number') return value
  const parsed = Number(value.replace(/,/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatDate(input: string | Date, style: 'short' | 'long' | 'numeric' = 'short') {
  const date = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(date.getTime())) return '—'
  if (style === 'long') {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date)
  }
  if (style === 'numeric') {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date)
  }
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateShort(input: string | Date) {
  const date = typeof input === 'string' ? new Date(input) : input
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function formatTime(input: string | Date) {
  const date = typeof input === 'string' ? new Date(input) : input
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDateTime(input: string | Date) {
  return `${formatDate(input)} · ${formatTime(input)}`
}

export function formatTimeAgo(input: string | Date, now: Date = DEMO_NOW) {
  const date = typeof input === 'string' ? new Date(input) : input
  const diffMs = now.getTime() - date.getTime()
  const minutes = Math.round(diffMs / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  const months = Math.round(days / 30)
  return `${months} month${months === 1 ? '' : 's'} ago`
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('255')) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }
  return phone
}
