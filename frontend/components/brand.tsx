import Link from 'next/link'
import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand shadow-sm',
        className
      )}
    >
      <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true" fill="none">
        <path
          d="M7.5 23.5 13 17.5l3.8 3 7.2-9"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.2 11.5H24V16.3"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.8 8.2c4.4-.4 7 1.6 7.6 5.9-4.3.6-7-1.5-7.6-5.9Z"
          fill="#22C55E"
        />
      </svg>
    </span>
  )
}

export function Brand({
  href = '/',
  className,
  showTagline = false,
}: {
  href?: string
  className?: string
  showTagline?: boolean
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-lg', className)}
      aria-label="ShambaPulse home"
    >
      <BrandMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[19px] font-extrabold tracking-tight text-foreground">
          Shamba<span className="text-primary">Pulse</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-muted-foreground">
            Market Intelligence
          </span>
        )}
      </span>
    </Link>
  )
}
