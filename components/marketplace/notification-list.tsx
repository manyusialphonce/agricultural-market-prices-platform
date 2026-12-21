'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BellRing, Check, CheckCheck, HandCoins, Loader2, MessageSquare, Package, ShoppingBasket, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { markAllNotificationsRead, markNotificationRead } from '@/app/actions/marketplace'
import { formatTimeAgo } from '@/lib/format'
import type { NotificationRow } from '@/lib/marketplace'
import { cn } from '@/lib/utils'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  request: HandCoins,
  order: Truck,
  message: MessageSquare,
  listing: Package,
  account: ShoppingBasket,
  moderation: BellRing,
}

export function NotificationList({ notifications }: { notifications: NotificationRow[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [markingAll, setMarkingAll] = React.useState(false)
  const unread = notifications.filter((item) => !item.read).length

  async function markRead(id: string) {
    setBusyId(id)
    try {
      const result = await markNotificationRead(id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function markAll() {
    setMarkingAll(true)
    try {
      const result = await markAllNotificationsRead()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('All notifications marked as read')
      router.refresh()
    } finally {
      setMarkingAll(false)
    }
  }

  if (notifications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <span className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
          <BellRing className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-3 font-display text-lg font-bold tracking-tight text-foreground">You are all caught up</p>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          Updates about your listings, purchase requests, orders and messages will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground" role="status">
          <span className="font-semibold text-foreground">{unread}</span> unread of {notifications.length} notifications
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={markAll}
          disabled={markingAll || unread === 0}
          className="h-9 rounded-xl"
        >
          {markingAll ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />}
          Mark all as read
        </Button>
      </div>

      <ul className="flex flex-col gap-2.5">
        {notifications.map((item) => {
          const Icon = ICONS[item.kind] ?? BellRing
          return (
            <li
              key={item.id}
              className={cn(
                'flex flex-wrap items-start gap-3 rounded-2xl border p-4',
                item.read ? 'border-border bg-card' : 'border-primary/25 bg-brand-soft/60'
              )}
            >
              <span
                className={cn(
                  'inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                  item.read ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground'
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-semibold text-foreground">{item.title}</span>
                  {!item.read && (
                    <span className="rounded-full bg-destructive px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      New
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{item.body}</p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">{formatTimeAgo(item.createdAt, new Date())}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.href && (
                  <Link
                    href={item.href}
                    className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    Open
                  </Link>
                )}
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markRead(item.id)}
                    disabled={busyId === item.id}
                    aria-label={`Mark "${item.title}" as read`}
                    className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
                  >
                    {busyId === item.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
