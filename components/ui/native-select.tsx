import * as React from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type NativeSelectProps = Omit<React.ComponentProps<'select'>, 'size'> & {
  wrapperClassName?: string
  size?: 'default' | 'sm'
}

/**
 * Accessible, mobile-friendly select that keeps the platform's input styling.
 */
export function NativeSelect({
  className,
  wrapperClassName,
  size = 'default',
  children,
  ...props
}: NativeSelectProps) {
  return (
    <span className={cn('relative inline-flex w-full', wrapperClassName)}>
      <select
        className={cn(
          'w-full appearance-none rounded-lg border border-input bg-card py-1.5 pr-8 pl-3 text-sm text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground hover:border-ring/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30',
          size === 'default' ? 'h-9' : 'h-8 text-[13px]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  )
}
