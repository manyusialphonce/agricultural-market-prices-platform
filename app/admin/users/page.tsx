'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  BadgeCheck,
  Eye,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  SearchX,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Pagination,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { Badge } from '@/components/shared/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FARMERS,
  REGIONS,
  getCommodity,
  getRegion,
  type Farmer,
} from '@/lib/data'
import { formatDate, formatNumber, formatPhone, formatTimeAgo, initials } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 8

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<Farmer[]>(() => FARMERS.map((farmer) => ({ ...farmer })))
  const [search, setSearch] = React.useState('')
  const [regionFilter, setRegionFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'suspended'>('all')
  const [roleFilter, setRoleFilter] = React.useState<'all' | 'Farmer' | 'Contributor'>('all')
  const [page, setPage] = React.useState(1)

  const [viewUserId, setViewUserId] = React.useState<string | null>(null)
  const [confirmState, setConfirmState] = React.useState<{
    id: string
    action: 'activate' | 'deactivate'
  } | null>(null)

  const viewed = users.find((user) => user.id === viewUserId) ?? null
  const confirmUser = confirmState ? users.find((user) => user.id === confirmState.id) : null

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return users.filter((user) => {
      if (regionFilter !== 'all' && user.regionId !== regionFilter) return false
      if (statusFilter !== 'all' && user.status !== statusFilter) return false
      if (roleFilter !== 'all' && user.role !== roleFilter) return false
      if (query) {
        const haystack = [
          user.name,
          user.email,
          user.phone,
          user.id,
          user.district,
          getRegion(user.regionId)?.name ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [users, search, regionFilter, statusFilter, roleFilter])

  React.useEffect(() => {
    setPage(1)
  }, [search, regionFilter, statusFilter, roleFilter])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const activeCount = users.filter((user) => user.status === 'active').length
  const suspendedCount = users.length - activeCount
  const contributorCount = users.filter((user) => user.role === 'Contributor').length

  const activeFilters =
    (search ? 1 : 0) +
    (regionFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (roleFilter !== 'all' ? 1 : 0)

  function resetFilters() {
    setSearch('')
    setRegionFilter('all')
    setStatusFilter('all')
    setRoleFilter('all')
  }

  function updateUser(id: string, patch: Partial<Farmer>) {
    setUsers((prev) => prev.map((user) => (user.id === id ? { ...user, ...patch } : user)))
  }

  function applyStatusChange() {
    if (!confirmState || !confirmUser) return
    const nextStatus = confirmState.action === 'activate' ? 'active' : 'suspended'
    updateUser(confirmUser.id, { status: nextStatus })
    toast.success(
      confirmState.action === 'activate'
        ? `${confirmUser.name} has been reactivated`
        : `${confirmUser.name} has been deactivated`
    )
    setConfirmState(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Users"
        title="Farmers & Users"
        description="View registered farmer profiles, search and filter the directory, manage access permissions and activate or deactivate accounts."
      />

      <DemoNotice>
        User management changes on this page are applied to the demo dataset in memory only and
        reset when you reload.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total registered farmers" value={formatNumber(users.length)} hint="Demo farmer profiles" icon={Users} tone="brand" />
        <StatCard label="Active accounts" value={formatNumber(activeCount)} hint="Can sign in and receive alerts" icon={UserCheck} tone="info" />
        <StatCard label="Deactivated accounts" value={formatNumber(suspendedCount)} hint="Access currently suspended" icon={UserX} tone="warning" />
        <StatCard label="Price contributors" value={formatNumber(contributorCount)} hint="Allowed to submit market prices" icon={BadgeCheck} tone="neutral" />
      </div>

      <Panel>
        <PanelHeader
          icon={Users}
          title="Farmer directory"
          description={`${filtered.length} of ${users.length} farmers match the current filters`}
          action={
            activeFilters > 0 ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters ({activeFilters})
              </button>
            ) : undefined
          }
        />
        <PanelBody className="grid gap-4 pt-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="users-search" className="text-[12.5px] font-medium text-muted-foreground">
              Search farmers
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="users-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, email, phone, ID or district…"
                className="h-9 pr-3 pl-9 text-sm"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="users-region" className="text-[12.5px] font-medium text-muted-foreground">
              Region
            </Label>
            <NativeSelect id="users-region" value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)}>
              <option value="all">All regions</option>
              {REGIONS.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="users-status" className="text-[12.5px] font-medium text-muted-foreground">
                Status
              </Label>
              <NativeSelect
                id="users-status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="users-role" className="text-[12.5px] font-medium text-muted-foreground">
                Access
              </Label>
              <NativeSelect
                id="users-role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}
              >
                <option value="all">All</option>
                <option value="Farmer">Farmer</option>
                <option value="Contributor">Contributor</option>
              </NativeSelect>
            </div>
          </div>
        </PanelBody>

        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No farmers match your filters"
            description="Try a different name, region or account status."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto border-t border-border">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {['Farmer', 'Phone', 'Location', 'Preferred crops', 'Joined', 'Status'].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          'py-2.5 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase',
                          index === 0 ? 'pr-3 pl-5' : 'px-3'
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                    <th scope="col" className="py-2.5 pr-5 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paged.map((user) => {
                    const region = getRegion(user.regionId)
                    return (
                      <tr key={user.id} className="transition-colors hover:bg-muted/40">
                        <td className="py-3 pr-3 pl-5">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-display text-xs font-bold text-primary">
                              {initials(user.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                                {user.name}
                                {user.role === 'Contributor' && <Badge tone="info">Contributor</Badge>}
                              </p>
                              <p className="truncate text-[11.5px] text-muted-foreground">
                                {user.email} · {user.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[13px] whitespace-nowrap text-foreground tabular-nums">
                          {formatPhone(user.phone)}
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] font-medium whitespace-nowrap text-foreground">
                            {region?.name}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">{user.district}</p>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {user.commodityIds.slice(0, 2).map((id) => (
                              <span
                                key={id}
                                className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                              >
                                {getCommodity(id)?.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] whitespace-nowrap text-foreground">
                            {formatDate(user.joinedAt)}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            Active {formatTimeAgo(user.lastActiveAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={user.status === 'active' ? 'success' : 'danger'} icon={user.status === 'active' ? UserCheck : UserX}>
                            {user.status === 'active' ? 'Active' : 'Suspended'}
                          </Badge>
                        </td>
                        <td className="py-3 pr-5 pl-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewUserId(user.id)}
                              aria-label={`View profile for ${user.name}`}
                              title="View profile"
                              className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <Eye className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  id: user.id,
                                  action: user.status === 'active' ? 'deactivate' : 'activate',
                                })
                              }
                              aria-label={
                                user.status === 'active'
                                  ? `Deactivate ${user.name}`
                                  : `Activate ${user.name}`
                              }
                              title={user.status === 'active' ? 'Deactivate account' : 'Activate account'}
                              className={cn(
                                'inline-flex size-8 items-center justify-center rounded-lg border transition-colors',
                                user.status === 'active'
                                  ? 'border-border bg-card text-muted-foreground hover:bg-danger-soft hover:text-destructive'
                                  : 'border-positive/30 bg-positive-soft text-positive hover:bg-positive/15'
                              )}
                            >
                              {user.status === 'active' ? (
                                <UserX className="size-4" aria-hidden="true" />
                              ) : (
                                <UserCheck className="size-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-5 py-3.5">
              <Pagination
                page={safePage}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
              />
            </div>
          </>
        )}
      </Panel>

      {/* User profile dialog */}
      <Dialog open={Boolean(viewed)} onOpenChange={(open) => !open && setViewUserId(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          {viewed && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-lg font-bold">Farmer profile</DialogTitle>
                <DialogDescription>
                  {viewed.id} · joined {formatDate(viewed.joinedAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-3.5">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-display text-sm font-extrabold text-primary">
                  {initials(viewed.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold text-foreground">{viewed.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={viewed.status === 'active' ? 'success' : 'danger'}>
                      {viewed.status === 'active' ? 'Active' : 'Suspended'}
                    </Badge>
                    <Badge tone={viewed.role === 'Contributor' ? 'info' : 'neutral'}>
                      {viewed.role}
                    </Badge>
                    <span className="text-[11.5px] text-muted-foreground">
                      Last active {formatTimeAgo(viewed.lastActiveAt)}
                    </span>
                  </div>
                </div>
              </div>

              <dl className="grid gap-3 rounded-xl border border-border bg-muted/40 p-3.5 text-[13px] sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-[11.5px] text-muted-foreground">Email</dt>
                    <dd className="truncate font-medium text-foreground">{viewed.email}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Phone</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatPhone(viewed.phone)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2 sm:col-span-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Location</dt>
                    <dd className="font-medium text-foreground">
                      {viewed.district}, {getRegion(viewed.regionId)?.name}
                    </dd>
                  </div>
                </div>
              </dl>

              <div>
                <p className="text-[12.5px] font-medium text-muted-foreground">Preferred crops</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {viewed.commodityIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
                    >
                      {getCommodity(id)?.name}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Price submissions recorded: {formatNumber(viewed.submissions)}
                </p>
              </div>

              <div className="rounded-xl border border-border p-3.5">
                <p className="text-[12.5px] font-semibold text-foreground">Access &amp; permissions</p>
                <div className="mt-2.5 flex flex-col divide-y divide-border">
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
                    <span className="text-[13px] text-foreground">Price alerts</span>
                    <Switch
                      checked={viewed.permissions.priceAlerts}
                      onCheckedChange={(checked) =>
                        updateUser(viewed.id, {
                          permissions: { ...viewed.permissions, priceAlerts: checked },
                        })
                      }
                      aria-label="Price alerts permission"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
                    <span className="text-[13px] text-foreground">SMS alerts</span>
                    <Switch
                      checked={viewed.permissions.smsAlerts}
                      onCheckedChange={(checked) =>
                        updateUser(viewed.id, {
                          permissions: { ...viewed.permissions, smsAlerts: checked },
                        })
                      }
                      aria-label="SMS alerts permission"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
                    <span className="text-[13px] text-foreground">
                      Submit market prices (contributor access)
                    </span>
                    <Switch
                      checked={viewed.permissions.submitPrices || viewed.role === 'Contributor'}
                      onCheckedChange={(checked) =>
                        updateUser(viewed.id, {
                          role: checked ? 'Contributor' : 'Farmer',
                          permissions: { ...viewed.permissions, submitPrices: checked },
                        })
                      }
                      aria-label="Submit market prices permission"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant={viewed.status === 'active' ? 'destructive' : 'default'}
                  onClick={() => {
                    setViewUserId(null)
                    setConfirmState({
                      id: viewed.id,
                      action: viewed.status === 'active' ? 'deactivate' : 'activate',
                    })
                  }}
                  className="h-9 rounded-xl px-3.5 text-[13px]"
                >
                  {viewed.status === 'active' ? 'Deactivate account' : 'Activate account'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    toast.success(`Permissions for ${viewed.name} updated`)
                    setViewUserId(null)
                  }}
                  className="h-9 rounded-xl px-3.5 text-[13px]"
                >
                  Done
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm status change */}
      <Dialog open={Boolean(confirmState)} onOpenChange={(open) => !open && setConfirmState(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              {confirmState?.action === 'activate' ? 'Activate this account?' : 'Deactivate this account?'}
            </DialogTitle>
            <DialogDescription className="leading-relaxed">
              {confirmUser && confirmState?.action === 'activate' && (
                <>
                  {confirmUser.name} will be able to sign in, receive price alerts and use their
                  saved favorites again.
                </>
              )}
              {confirmUser && confirmState?.action === 'deactivate' && (
                <>
                  {confirmUser.name} will immediately lose access to the farmer portal, price
                  alerts and saved items. In this demo, the change only lasts for the current
                  session.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmState(null)}
              className="h-9 rounded-xl px-3.5 text-[13px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={applyStatusChange}
              className={cn(
                'h-9 rounded-xl px-3.5 text-[13px]',
                confirmState?.action === 'deactivate' && 'bg-destructive text-white hover:bg-destructive/90'
              )}
            >
              {confirmState?.action === 'activate' ? 'Activate account' : 'Deactivate account'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
