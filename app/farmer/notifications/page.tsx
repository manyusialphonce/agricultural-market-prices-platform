'use client'

import * as React from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Check,
  Mail,
  RefreshCw,
  Save,
  Smartphone,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import {
  useAppState,
  type NotificationKind,
  type NotificationPrefs,
} from '@/components/app-state'
import { EmptyState, PageHeader, Segmented } from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody, PanelFooter } from '@/components/shared/panel'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { formatTimeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'

const KIND_META: Record<NotificationKind, { label: string; icon: LucideIcon; tone: string }> = {
  'price-up': { label: 'Price increase', icon: TrendingUp, tone: 'bg-positive-soft text-positive' },
  'price-down': { label: 'Price decrease', icon: TrendingDown, tone: 'bg-danger-soft text-destructive' },
  'price-update': { label: 'Price update', icon: RefreshCw, tone: 'bg-info-soft text-info' },
  announcement: { label: 'Market announcement', icon: BellRing, tone: 'bg-brand-soft text-primary' },
}

const READ_OPTIONS = [
  { value: 'all' as const, label: 'All' },
  { value: 'unread' as const, label: 'Unread' },
]

export default function NotificationsPage() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    notificationPrefs,
    setNotificationPrefs,
  } = useAppState()

  const [readFilter, setReadFilter] = React.useState<'all' | 'unread'>('all')
  const [typeFilter, setTypeFilter] = React.useState<'all' | NotificationKind>('all')
  const [prefs, setPrefs] = React.useState<NotificationPrefs>(notificationPrefs)

  const unread = notifications.filter((notification) => !notification.read).length

  const filtered = notifications.filter((notification) => {
    if (readFilter === 'unread' && notification.read) return false
    if (typeFilter !== 'all' && notification.kind !== typeFilter) return false
    return true
  })

  function updatePrefs(patch: Partial<NotificationPrefs>) {
    setPrefs((prev) => ({ ...prev, ...patch }))
  }

  function updateChannel(channel: keyof NotificationPrefs['channels'], value: boolean) {
    setPrefs((prev) => ({ ...prev, channels: { ...prev.channels, [channel]: value } }))
  }

  function savePreferences() {
    setNotificationPrefs(prefs)
    toast.success('Notification preferences saved')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        description="Stay on top of price increases, price decreases, fresh price records and market announcements for the crops you follow."
        actions={
          <button
            type="button"
            onClick={() => {
              markAllNotificationsRead()
              toast.success('All notifications marked as read')
            }}
            disabled={unread === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
          >
            <Check className="size-4" aria-hidden="true" />
            Mark all as read
          </button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Panel>
            <PanelHeader
              icon={Bell}
              title="Notification center"
              description={`${unread} unread of ${notifications.length} notifications`}
            />
            <div className="flex flex-wrap items-center gap-3 px-5 pt-3">
              <Segmented
                options={READ_OPTIONS}
                value={readFilter}
                onChange={setReadFilter}
                ariaLabel="Filter notifications by read state"
              />
              <NativeSelect
                aria-label="Filter notifications by type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as 'all' | NotificationKind)}
                wrapperClassName="w-[210px]"
              >
                <option value="all">All notification types</option>
                <option value="price-up">Price increases</option>
                <option value="price-down">Price decreases</option>
                <option value="price-update">Price updates</option>
                <option value="announcement">Market announcements</option>
              </NativeSelect>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Bell}
                title={readFilter === 'unread' ? 'You are all caught up' : 'No notifications match this filter'}
                description="Try a different notification type or switch back to all notifications."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setReadFilter('all')
                      setTypeFilter('all')
                    }}
                    className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    Show all notifications
                  </button>
                }
              />
            ) : (
              <ul className="mt-4 divide-y divide-border border-t border-border">
                {filtered.map((notification) => {
                  const meta = KIND_META[notification.kind]
                  return (
                    <li
                      key={notification.id}
                      className={cn(
                        'flex gap-3.5 px-5 py-4 transition-colors',
                        !notification.read && 'bg-brand-soft/40'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                          meta.tone
                        )}
                      >
                        <meta.icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {!notification.read && (
                            <span
                              className="size-2 shrink-0 rounded-full bg-brand-accent"
                              aria-label="Unread"
                            />
                          )}
                          <p
                            className={cn(
                              'text-[13.5px] leading-snug text-foreground',
                              notification.read ? 'font-medium' : 'font-semibold'
                            )}
                          >
                            {notification.title}
                          </p>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                          {notification.body}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11.5px] text-muted-foreground">
                            {formatTimeAgo(notification.createdAt)}
                          </span>
                          <span className="text-muted-foreground" aria-hidden="true">
                            ·
                          </span>
                          <Link
                            href={notification.href}
                            onClick={() => markNotificationRead(notification.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                          >
                            Open
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                          </Link>
                          {!notification.read && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(notification.id)}
                              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-brand-soft"
                            >
                              <Check className="size-3.5" aria-hidden="true" />
                              Mark as read
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <PanelFooter>
              <p className="text-xs text-muted-foreground">
                Showing {filtered.length} of {notifications.length} notifications
              </p>
            </PanelFooter>
          </Panel>
        </div>

        <div className="xl:col-span-4">
          <Panel className="xl:sticky xl:top-24">
            <PanelHeader
              icon={BellRing}
              title="Notification preferences"
              description="Choose which alerts you receive and how they reach you."
            />
            <PanelBody className="flex flex-col gap-5 pt-3">
              <fieldset>
                <legend className="text-[12.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Alert types
                </legend>
                <div className="mt-2.5 flex flex-col divide-y divide-border">
                  {(
                    [
                      { key: 'priceIncrease', label: 'Price increase alerts', hint: 'When a crop you follow rises' },
                      { key: 'priceDecrease', label: 'Price decrease alerts', hint: 'When prices fall in your markets' },
                      { key: 'newPrices', label: 'Price updates', hint: 'New price records are published' },
                      { key: 'announcements', label: 'Market announcements', hint: 'Trading hours and notices' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between gap-4 py-2.5"
                    >
                      <span>
                        <span className="block text-[13px] font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="block text-xs text-muted-foreground">{item.hint}</span>
                      </span>
                      <Switch
                        checked={prefs[item.key]}
                        onCheckedChange={(checked) => updatePrefs({ [item.key]: checked })}
                        aria-label={item.label}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-[12.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Delivery channels
                </legend>
                <div className="mt-2.5 flex flex-col divide-y divide-border">
                  {(
                    [
                      { key: 'inApp', label: 'In-app notifications', icon: Bell },
                      { key: 'sms', label: 'SMS alerts', icon: Smartphone },
                      { key: 'email', label: 'Email updates', icon: Mail },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between gap-4 py-2.5"
                    >
                      <span className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
                        <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {item.label}
                      </span>
                      <Switch
                        checked={prefs.channels[item.key]}
                        onCheckedChange={(checked) => updateChannel(item.key, checked)}
                        aria-label={item.label}
                      />
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
                  Alerts are tailored to the crops and markets you follow. Your phone number and
                  email address are taken from your profile.
                </p>
              </fieldset>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notif-frequency" className="text-[12.5px] font-medium text-muted-foreground">
                  How often should we notify you?
                </Label>
                <NativeSelect
                  id="notif-frequency"
                  value={prefs.frequency}
                  onChange={(event) =>
                    updatePrefs({ frequency: event.target.value as NotificationPrefs['frequency'] })
                  }
                >
                  <option value="instant">As it happens</option>
                  <option value="daily">Daily summary</option>
                  <option value="weekly">Weekly summary</option>
                </NativeSelect>
              </div>
            </PanelBody>
            <PanelFooter>
              <button
                type="button"
                onClick={savePreferences}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Save className="size-4" aria-hidden="true" />
                Save preferences
              </button>
            </PanelFooter>
          </Panel>
        </div>
      </div>
    </div>
  )
}
