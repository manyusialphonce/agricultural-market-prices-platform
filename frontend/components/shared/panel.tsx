import * as React from 'react'
import { cn } from '@/lib/utils'

export function Panel({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        className
      )}
      {...props}
    />
  )
}

export function PanelHeader({
  title,
  description,
  action,
  icon: Icon,
  className,
  titleClassName,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
  className?: string
  titleClassName?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 pb-1',
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
            <Icon className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className={cn('font-display text-[15px] leading-snug font-bold tracking-tight text-foreground', titleClassName)}>
            {title}
          </h3>
          {description && (
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

export function PanelBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('px-5 py-4', className)} {...props} />
}

export function PanelFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3',
        className
      )}
      {...props}
    />
  )
}
