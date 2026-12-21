import * as React from 'react'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Clock, Minus, ShieldCheck, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatPct } from '@/lib/format'

const toneStyles: Record<string, string> = {
  brand: 'bg-brand-soft text-primary',
  success: 'bg-positive-soft text-positive',
  warning: 'bg-warning-soft text-amber-700 dark:text-amber-300',
  danger: 'bg-danger-soft text-destructive',
  info: 'bg-info-soft text-info',
  neutral: 'bg-muted text-muted-foreground',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
  icon: Icon,
}: {
  tone?: keyof typeof toneStyles
  className?: string
  children: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] leading-5 font-medium whitespace-nowrap',
        toneStyles[tone],
        className
      )}
    >
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  )
}

export function VerificationBadge({
  status,
  className,
}: {
  status: 'verified' | 'pending' | 'rejected'
  className?: string
}) {
  if (status === 'verified') {
    return (
      <Badge tone="success" icon={ShieldCheck} className={className}>
        Verified
      </Badge>
    )
  }
  if (status === 'pending') {
    return (
      <Badge tone="warning" icon={Clock} className={className}>
        Pending review
      </Badge>
    )
  }
  return (
    <Badge tone="danger" icon={XCircle} className={className}>
      Rejected
    </Badge>
  )
}

export function TrendBadge({
  value,
  label,
  className,
}: {
  value: number
  label?: string
  className?: string
}) {
  const rounded = Math.round(value * 10) / 10
  const direction = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] leading-4 font-semibold tabular-nums',
        direction === 'up' && 'bg-positive-soft text-positive',
        direction === 'down' && 'bg-danger-soft text-destructive',
        direction === 'flat' && 'bg-muted text-muted-foreground',
        className
      )}
      title={label ? `${formatPct(value)} ${label}` : formatPct(value)}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {formatPct(value)}
    </span>
  )
}

export function VerifiedTick({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-[11.5px] font-medium text-positive', className)}>
      <CheckCircle2 className="size-3.5" aria-hidden="true" />
      Verified data
    </span>
  )
}
