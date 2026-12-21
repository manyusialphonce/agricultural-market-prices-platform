'use client'

import * as React from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Info, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Panel } from './panel'
import { TrendBadge } from './status-badge'

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  trendLabel,
  tone = 'brand',
  href,
  className,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: LucideIcon
  trend?: number
  trendLabel?: string
  tone?: 'brand' | 'info' | 'warning' | 'neutral'
  href?: string
  className?: string
}) {
  const iconTone = {
    brand: 'bg-brand-soft text-primary',
    info: 'bg-info-soft text-info',
    warning: 'bg-warning-soft text-amber-700 dark:text-amber-300',
    neutral: 'bg-muted text-muted-foreground',
  }[tone]

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-lg', iconTone)}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-[26px] leading-none font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {typeof trend === 'number' && <TrendBadge value={trend} label={trendLabel} />}
        {hint && <span className="leading-snug">{hint}</span>}
      </div>
    </>
  )

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          'block rounded-2xl border border-border bg-card p-5 transition-colors hover:border-ring/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
          className
        )}
      >
        {body}
      </Link>
    )
  }

  return <Panel className={cn('p-5', className)}>{body}</Panel>
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  eyebrow?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-xs font-semibold tracking-wide text-primary uppercase">{eyebrow}</div>}
        <h1 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-foreground text-balance sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'default',
}: {
  options: { value: T; label: string; icon?: LucideIcon }[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
  size?: 'default' | 'sm'
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-muted p-1 no-scrollbar',
        className
      )}
    >
      {options.map((option) => {
        const Icon = option.icon
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
              size === 'default' ? 'h-8 px-3 text-[13px]' : 'h-7 px-2.5 text-xs',
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {Icon && <Icon className="size-3.5" aria-hidden="true" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <span className="mb-3 inline-flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <h3 className="font-display text-base font-bold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  totalItems,
  pageSize,
  className,
}: {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  totalItems?: number
  pageSize?: number
  className?: string
}) {
  if (pageCount <= 1 && !totalItems) return null
  const pages = buildPageList(page, pageCount)
  const from = totalItems && pageSize ? Math.min(totalItems, (page - 1) * pageSize + 1) : null
  const to = totalItems && pageSize ? Math.min(totalItems, page * pageSize) : null

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <p className="text-xs text-muted-foreground tabular-nums">
        {from && to && totalItems
          ? `Showing ${from}–${to} of ${totalItems.toLocaleString('en-US')}`
          : `Page ${page} of ${Math.max(1, pageCount)}`}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-medium tabular-nums transition-colors',
                p === page
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}

function buildPageList(page: number, pageCount: number): (number | '…')[] {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1)
  const pages = new Set<number>([1, pageCount, page, page - 1, page + 1])
  const list = Array.from(pages)
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b)
  const result: (number | '…')[] = []
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) result.push('…')
    result.push(p)
  })
  return result
}

export function InfoTip({ children, label = 'More information' }: { children: React.ReactNode; label?: string }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={label}
        className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 bottom-full z-30 mb-1.5 hidden w-60 rounded-lg bg-foreground px-3 py-2 text-left text-xs leading-relaxed font-normal text-background shadow-lg group-hover:block group-focus-within:block"
      >
        {children}
      </span>
    </span>
  )
}

export function DemoNotice({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-300',
        className
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>
        {children ??
          'Demo prototype: prices, markets and people shown here are illustrative sample data, not verified real-time market information.'}
      </span>
    </div>
  )
}
