'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  BadgeCheck,
  Ban,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
  Users as UsersIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/shared/status-badge'
import { adminSetUserDisabled, adminSetUserVerified } from '@/app/actions/marketplace'
import { formatDate, initials } from '@/lib/format'
import { cn } from '@/lib/utils'

export type AdminUserRow = {
  id: string
  name: string
  email: string
  phone: string
  role: string
  regionName: string
  district: string
  verified: boolean
  disabled: boolean
  createdAt: string
  listings: number
  orders: number
}

const ROLE_LABEL: Record<string, string> = {
  farmer: 'Farmer',
  buyer: 'Buyer',
  administrator: 'Administrator',
}

const TABS = [
  { id: 'all', label: 'Everyone' },
  { id: 'farmer', label: 'Farmers' },
  { id: 'buyer', label: 'Buyers' },
  { id: 'administrator', label: 'Administrators' },
  { id: 'disabled', label: 'Disabled' },
] as const

export function UsersManager({ users }: { users: AdminUserRow[] }) {
  const router = useRouter()
  const [tab, setTab] = React.useState<string>('all')
  const [query, setQuery] = React.useState('')
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [disableFor, setDisableFor] = React.useState<string | null>(null)
  const [disableReason, setDisableReason] = React.useState('')

  const counts = React.useMemo(() => {
    const result: Record<string, number> = { all: users.length }
    for (const user of users) {
      result[user.role] = (result[user.role] ?? 0) + 1
      if (user.disabled) result.disabled = (result.disabled ?? 0) + 1
    }
    return result
  }, [users])

  const visible = users.filter((user) => {
    if (tab === 'disabled' && !user.disabled) return false
    if (tab !== 'all' && tab !== 'disabled' && user.role !== tab) return false
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    return `${user.name} ${user.email} ${user.phone} ${user.district} ${user.regionName}`.toLowerCase().includes(needle)
  })

  async function run(id: string, task: () => Promise<{ ok: boolean; error?: string }>, message: string) {
    setBusyId(id)
    try {
      const result = await task()
      if (!result.ok) {
        toast.error(result.error ?? 'That action could not be completed.')
        return
      }
      toast.success(message)
      setDisableFor(null)
      setDisableReason('')
      router.refresh()
    } catch (error) {
      console.log('[v0] admin user action failed:', error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter users" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors',
                tab === item.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
              <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', tab === item.id ? 'bg-primary-foreground/20' : 'bg-muted')}>
                {counts[item.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-[280px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="user-search" className="sr-only">
            Search users
          </label>
          <Input
            id="user-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone or district…"
            className="h-9 pl-9 text-sm"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          No users match this view.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((user) => {
            const busy = busyId === user.id
            const isAdmin = user.role === 'administrator'
            const RoleIcon = user.role === 'farmer' ? Store : user.role === 'buyer' ? UsersIcon : ShieldCheck

            return (
              <li key={user.id} className={cn('rounded-2xl border bg-card p-4', user.disabled ? 'border-destructive/30' : 'border-border')}>
                <div className="flex flex-wrap items-start gap-4">
                  <span
                    className={cn(
                      'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                      user.disabled ? 'bg-danger-soft text-destructive' : 'bg-primary text-primary-foreground'
                    )}
                  >
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[14.5px] font-semibold text-foreground">{user.name}</h3>
                      <Badge tone={isAdmin ? 'info' : user.role === 'farmer' ? 'brand' : 'neutral'} icon={RoleIcon}>
                        {ROLE_LABEL[user.role] ?? user.role}
                      </Badge>
                      {user.verified && (
                        <Badge tone="success" icon={BadgeCheck}>
                          Verified
                        </Badge>
                      )}
                      {user.disabled && (
                        <Badge tone="danger" icon={Ban}>
                          Disabled
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-muted-foreground">
                      <span>{user.email}</span>
                      <span className="tabular-nums">{user.phone}</span>
                      <span>{[user.district, user.regionName].filter(Boolean).join(', ') || 'No location'}</span>
                      <span>Joined {formatDate(user.createdAt)}</span>
                    </p>
                    {!isAdmin && (
                      <p className="mt-1 text-[12px] text-muted-foreground tabular-nums">
                        {user.role === 'farmer' ? `${user.listings} listing${user.listings === 1 ? '' : 's'}` : `${user.orders} order${user.orders === 1 ? '' : 's'}`}
                      </p>
                    )}
                  </div>
                </div>

                {!isAdmin && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        run(
                          user.id,
                          () => adminSetUserVerified({ userId: user.id, verified: !user.verified }),
                          user.verified ? 'Verification removed' : 'Account verified'
                        )
                      }
                      className="h-9 rounded-xl"
                    >
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-3.5" />}
                      {user.verified ? 'Remove verification' : 'Verify account'}
                    </Button>

                    {user.disabled ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          run(user.id, () => adminSetUserDisabled({ userId: user.id, disabled: false }), 'Account reinstated')
                        }
                        className="h-9 rounded-xl"
                      >
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-3.5" />}
                        Reinstate account
                      </Button>
                    ) : disableFor === user.id ? (
                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        <label htmlFor={`disable-reason-${user.id}`} className="sr-only">
                          Reason for disabling the account
                        </label>
                        <Input
                          id={`disable-reason-${user.id}`}
                          value={disableReason}
                          onChange={(event) => setDisableReason(event.target.value)}
                          placeholder="Reason (shared with the user)"
                          className="h-9 w-full text-sm sm:w-[240px]"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() =>
                            run(
                              user.id,
                              () => adminSetUserDisabled({ userId: user.id, disabled: true, reason: disableReason }),
                              'Account disabled and signed out'
                            )
                          }
                          className="h-9 rounded-xl"
                        >
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-3.5" />}
                          Confirm disable
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setDisableFor(null)} className="h-9 rounded-xl">
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => {
                          setDisableFor(user.id)
                          setDisableReason('')
                        }}
                        className="h-9 rounded-xl text-destructive hover:bg-danger-soft"
                      >
                        <Ban className="size-3.5" />
                        Disable account
                      </Button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
