'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  Check,
  MapPin,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Store,
} from 'lucide-react'
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  StatCard,
} from '@/components/shared/data-display'
import { Panel, PanelHeader, PanelBody } from '@/components/shared/panel'
import { Badge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  COMMODITIES,
  MARKETS,
  REGIONS,
  getCommodity,
  getRegion,
  type Market,
} from '@/lib/data'
import { formatNumber, formatTZS } from '@/lib/format'
import { cn } from '@/lib/utils'

type ManagedMarket = Market & { isNew?: boolean }

type MarketForm = {
  name: string
  regionId: string
  district: string
  type: Market['type']
  status: Market['status']
  weeklyVolumeTons: string
  handlingFee: string
  lat: string
  lng: string
  description: string
  commodities: string[]
}

type FormErrors = Partial<Record<'name' | 'regionId' | 'district' | 'weeklyVolumeTons' | 'handlingFee' | 'lat' | 'lng' | 'commodities', string>>

const TYPE_LABELS: Record<Market['type'], string> = {
  urban: 'Urban market',
  assembly: 'Assembly market',
  border: 'Border market',
}

const EMPTY_FORM: MarketForm = {
  name: '',
  regionId: '',
  district: '',
  type: 'urban',
  status: 'active',
  weeklyVolumeTons: '',
  handlingFee: '1500',
  lat: '-6.8',
  lng: '39.28',
  description: '',
  commodities: ['maize'],
}

export default function AdminMarketsPage() {
  const [markets, setMarkets] = React.useState<ManagedMarket[]>(() =>
    MARKETS.map((market) => ({ ...market }))
  )
  const [search, setSearch] = React.useState('')
  const [regionFilter, setRegionFilter] = React.useState('all')
  const [typeFilter, setTypeFilter] = React.useState<'all' | Market['type']>('all')
  const [statusFilter, setStatusFilter] = React.useState<'all' | Market['status']>('all')

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [form, setForm] = React.useState<MarketForm>(EMPTY_FORM)
  const [errors, setErrors] = React.useState<FormErrors>({})

  const editingMarket = editingId ? markets.find((market) => market.id === editingId) : null

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return markets.filter((market) => {
      if (regionFilter !== 'all' && market.regionId !== regionFilter) return false
      if (typeFilter !== 'all' && market.type !== typeFilter) return false
      if (statusFilter !== 'all' && market.status !== statusFilter) return false
      if (query) {
        const haystack = [
          market.name,
          market.district,
          getRegion(market.regionId)?.name ?? '',
          market.description,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [markets, search, regionFilter, typeFilter, statusFilter])

  const activeMarkets = markets.filter((market) => market.status === 'active').length
  const regionsCovered = new Set(markets.map((market) => market.regionId)).size
  const avgCommodities =
    markets.length > 0
      ? markets.reduce((sum, market) => sum + market.commodities.length, 0) / markets.length
      : 0

  const activeFilters =
    (search ? 1 : 0) +
    (regionFilter !== 'all' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0)

  function resetFilters() {
    setSearch('')
    setRegionFilter('all')
    setTypeFilter('all')
    setStatusFilter('all')
  }

  function openAddDialog() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setDialogOpen(true)
  }

  function openEditDialog(market: ManagedMarket) {
    setEditingId(market.id)
    setForm({
      name: market.name,
      regionId: market.regionId,
      district: market.district,
      type: market.type,
      status: market.status,
      weeklyVolumeTons: String(market.weeklyVolumeTons),
      handlingFee: String(market.handlingFee),
      lat: String(market.lat),
      lng: String(market.lng),
      description: market.description,
      commodities: [...market.commodities],
    })
    setErrors({})
    setDialogOpen(true)
  }

  function updateForm<K extends keyof MarketForm>(key: K, value: MarketForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function toggleCommodity(id: string) {
    setForm((prev) => ({
      ...prev,
      commodities: prev.commodities.includes(id)
        ? prev.commodities.filter((item) => item !== id)
        : [...prev.commodities, id],
    }))
    if (errors.commodities) setErrors((prev) => ({ ...prev, commodities: undefined }))
  }

  function saveMarket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FormErrors = {}
    if (form.name.trim().length < 3) next.name = 'Enter the market name.'
    if (!form.regionId) next.regionId = 'Select a region.'
    if (!form.district) next.district = 'Select a district.'
    const volume = Number(form.weeklyVolumeTons)
    if (!Number.isFinite(volume) || volume < 0) next.weeklyVolumeTons = 'Enter weekly volume in tonnes.'
    const fee = Number(form.handlingFee)
    if (!Number.isFinite(fee) || fee < 0) next.handlingFee = 'Enter the handling fee in TZS.'
    const lat = Number(form.lat)
    if (!Number.isFinite(lat) || lat > 0 || lat < -13)
      next.lat = 'Enter a latitude between −13 and 0 (south of the equator).'
    const lng = Number(form.lng)
    if (!Number.isFinite(lng) || lng < 29 || lng > 41)
      next.lng = 'Enter a longitude between 29 and 41 (Tanzania).'
    if (form.commodities.length === 0) next.commodities = 'Select at least one commodity traded here.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    if (editingMarket) {
      setMarkets((prev) =>
        prev.map((market) =>
          market.id === editingMarket.id
            ? {
                ...market,
                name: form.name.trim(),
                regionId: form.regionId,
                district: form.district,
                type: form.type,
                status: form.status,
                weeklyVolumeTons: volume,
                handlingFee: fee,
                lat,
                lng,
                description: form.description.trim() || market.description,
                commodities: form.commodities,
              }
            : market
        )
      )
      toast.success(`${form.name.trim()} updated (demo session only)`)
    } else {
      const newMarket: ManagedMarket = {
        id: `${form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        name: form.name.trim(),
        regionId: form.regionId,
        district: form.district,
        type: form.type,
        status: form.status,
        weeklyVolumeTons: volume,
        handlingFee: fee,
        lat,
        lng,
        description: form.description.trim() || 'Added in the demo admin portal.',
        commodities: form.commodities,
        isNew: true,
      }
      setMarkets((prev) => [newMarket, ...prev])
      toast.success(`${newMarket.name} added to the demo market network`)
    }
    setDialogOpen(false)
  }

  function toggleStatus(market: ManagedMarket) {
    const nextStatus = market.status === 'active' ? 'inactive' : 'active'
    setMarkets((prev) =>
      prev.map((item) => (item.id === market.id ? { ...item, status: nextStatus } : item))
    )
    toast(
      nextStatus === 'active'
        ? `${market.name} is now active (demo)`
        : `${market.name} has been marked inactive (demo)`
    )
  }

  const formRegion = form.regionId ? getRegion(form.regionId) : undefined

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Network"
        title="Market Management"
        description="Add markets, edit their details and location, assign regions and districts, and manage which commodities each market supports."
        actions={
          <button
            type="button"
            onClick={openAddDialog}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add market
          </button>
        }
      />

      <DemoNotice>
        Market changes are applied to the demo dataset in memory only. New markets do not have
        generated price history.
      </DemoNotice>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total markets" value={formatNumber(markets.length)} hint="In the demo market network" icon={Store} tone="brand" />
        <StatCard label="Active markets" value={formatNumber(activeMarkets)} hint={`${markets.length - activeMarkets} inactive`} icon={Store} tone="info" />
        <StatCard label="Regions covered" value={formatNumber(regionsCovered)} hint={`of ${REGIONS.length} regions`} icon={MapPin} tone="neutral" />
        <StatCard label="Avg commodities per market" value={avgCommodities.toFixed(1)} hint={`Across ${COMMODITIES.length} tracked commodities`} icon={Package} tone="warning" />
      </div>

      <Panel>
        <PanelHeader
          icon={Store}
          title="Market network"
          description={`${filtered.length} of ${markets.length} markets shown`}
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
        <PanelBody className="grid gap-4 pt-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="flex flex-col gap-1.5 xl:col-span-2">
            <Label htmlFor="market-search" className="text-[12.5px] font-medium text-muted-foreground">
              Search markets
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="market-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Market, district or region…"
                className="h-9 pr-3 pl-9 text-sm"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="market-region-filter" className="text-[12.5px] font-medium text-muted-foreground">
              Region
            </Label>
            <NativeSelect
              id="market-region-filter"
              value={regionFilter}
              onChange={(event) => setRegionFilter(event.target.value)}
            >
              <option value="all">All regions</option>
              {REGIONS.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="market-type-filter" className="text-[12.5px] font-medium text-muted-foreground">
              Market type
            </Label>
            <NativeSelect
              id="market-type-filter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
            >
              <option value="all">All types</option>
              <option value="urban">Urban</option>
              <option value="assembly">Assembly</option>
              <option value="border">Border</option>
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="market-status-filter" className="text-[12.5px] font-medium text-muted-foreground">
              Status
            </Label>
            <NativeSelect
              id="market-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </NativeSelect>
          </div>
        </PanelBody>
      </Panel>

      {filtered.length === 0 ? (
        <Panel>
          <EmptyState
            icon={SearchX}
            title="No markets match your filters"
            description="Try a different region, market type or search term."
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
        </Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((market) => {
            const region = getRegion(market.regionId)
            const active = market.status === 'active'
            return (
              <Panel key={market.id} className={cn('flex flex-col p-4', !active && 'bg-muted/30')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={market.type === 'urban' ? 'info' : 'brand'}>
                        {TYPE_LABELS[market.type]}
                      </Badge>
                      <Badge tone={active ? 'success' : 'neutral'}>
                        {active ? 'Active' : 'Inactive'}
                      </Badge>
                      {market.isNew && <Badge tone="warning">New</Badge>}
                    </div>
                    <h3 className="mt-2 font-display text-[16px] leading-snug font-bold tracking-tight text-foreground">
                      {market.name}
                    </h3>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" aria-hidden="true" />
                      {region?.name} · {market.district}
                    </p>
                  </div>
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-2">
                    <span className="sr-only">
                      {active ? `Deactivate ${market.name}` : `Activate ${market.name}`}
                    </span>
                    <Switch
                      checked={active}
                      onCheckedChange={() => toggleStatus(market)}
                      aria-label={active ? `Deactivate ${market.name}` : `Activate ${market.name}`}
                    />
                  </label>
                </div>

                <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                  {market.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {market.commodities.slice(0, 4).map((id) => (
                    <span
                      key={id}
                      className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {getCommodity(id)?.name ?? id}
                    </span>
                  ))}
                  {market.commodities.length > 4 && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      +{market.commodities.length - 4} more
                    </span>
                  )}
                </div>

                <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Weekly volume</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatNumber(market.weeklyVolumeTons)} tonnes
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Handling fee</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {formatTZS(market.handlingFee)} / unit
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Location (lat, lng)</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {market.lat.toFixed(3)}, {market.lng.toFixed(3)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Commodities supported</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {market.commodities.length} of {COMMODITIES.length}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3.5 flex items-center gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => openEditDialog(market)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Edit market
                  </button>
                </div>
              </Panel>
            )
          })}
        </div>
      )}

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              {editingMarket ? `Edit ${editingMarket.name}` : 'Add a market'}
            </DialogTitle>
            <DialogDescription>
              {editingMarket
                ? 'Update market details, location and the commodities traded here.'
                : 'Register a new market in the demo network. It will not have generated price history.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveMarket} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="market-name" className="text-[13px]">
                Market name
              </Label>
              <Input
                id="market-name"
                value={form.name}
                onChange={(event) => updateForm('name', event.target.value)}
                placeholder="e.g. Tabora Central Market"
                aria-invalid={Boolean(errors.name) || undefined}
                className="h-9 text-sm"
              />
              {errors.name && <p role="alert" className="text-xs text-destructive">{errors.name}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-region" className="text-[13px]">
                  Region
                </Label>
                <NativeSelect
                  id="market-region"
                  value={form.regionId}
                  onChange={(event) => {
                    setForm((prev) => ({
                      ...prev,
                      regionId: event.target.value,
                      district: '',
                    }))
                    setErrors((prev) => ({ ...prev, regionId: undefined, district: undefined }))
                  }}
                  aria-invalid={Boolean(errors.regionId) || undefined}
                >
                  <option value="">Select region</option>
                  {REGIONS.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                </NativeSelect>
                {errors.regionId && <p role="alert" className="text-xs text-destructive">{errors.regionId}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-district" className="text-[13px]">
                  District
                </Label>
                <NativeSelect
                  id="market-district"
                  value={form.district}
                  onChange={(event) => updateForm('district', event.target.value)}
                  disabled={!formRegion}
                  aria-invalid={Boolean(errors.district) || undefined}
                  className="disabled:bg-muted"
                >
                  <option value="">{formRegion ? 'Select district' : 'Select a region first'}</option>
                  {formRegion?.districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </NativeSelect>
                {errors.district && <p role="alert" className="text-xs text-destructive">{errors.district}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-type" className="text-[13px]">
                  Market type
                </Label>
                <NativeSelect
                  id="market-type"
                  value={form.type}
                  onChange={(event) => updateForm('type', event.target.value as Market['type'])}
                >
                  <option value="urban">Urban market</option>
                  <option value="assembly">Assembly market</option>
                  <option value="border">Border market</option>
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-status" className="text-[13px]">
                  Status
                </Label>
                <NativeSelect
                  id="market-status"
                  value={form.status}
                  onChange={(event) => updateForm('status', event.target.value as Market['status'])}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-fee" className="text-[13px]">
                  Handling fee per unit (TZS)
                </Label>
                <Input
                  id="market-fee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={100}
                  value={form.handlingFee}
                  onChange={(event) => updateForm('handlingFee', event.target.value)}
                  aria-invalid={Boolean(errors.handlingFee) || undefined}
                  className="h-9 text-sm tabular-nums"
                />
                {errors.handlingFee && (
                  <p role="alert" className="text-xs text-destructive">{errors.handlingFee}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-volume" className="text-[13px]">
                  Weekly volume (tonnes)
                </Label>
                <Input
                  id="market-volume"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={10}
                  value={form.weeklyVolumeTons}
                  onChange={(event) => updateForm('weeklyVolumeTons', event.target.value)}
                  aria-invalid={Boolean(errors.weeklyVolumeTons) || undefined}
                  className="h-9 text-sm tabular-nums"
                />
                {errors.weeklyVolumeTons && (
                  <p role="alert" className="text-xs text-destructive">{errors.weeklyVolumeTons}</p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-lat" className="text-[13px]">
                  Latitude
                </Label>
                <Input
                  id="market-lat"
                  type="number"
                  inputMode="decimal"
                  step="0.0001"
                  value={form.lat}
                  onChange={(event) => updateForm('lat', event.target.value)}
                  aria-invalid={Boolean(errors.lat) || undefined}
                  className="h-9 text-sm tabular-nums"
                />
                {errors.lat && <p role="alert" className="text-xs text-destructive">{errors.lat}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="market-lng" className="text-[13px]">
                  Longitude
                </Label>
                <Input
                  id="market-lng"
                  type="number"
                  inputMode="decimal"
                  step="0.0001"
                  value={form.lng}
                  onChange={(event) => updateForm('lng', event.target.value)}
                  aria-invalid={Boolean(errors.lng) || undefined}
                  className="h-9 text-sm tabular-nums"
                />
                {errors.lng && <p role="alert" className="text-xs text-destructive">{errors.lng}</p>}
              </div>
            </div>
            <p className="-mt-2 text-[11.5px] text-muted-foreground">
              The map location is used to estimate transport distance for the selling calculator
              and market comparisons.
            </p>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="market-description" className="text-[13px]">
                Description
              </Label>
              <Textarea
                id="market-description"
                rows={2}
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="Short description of the market and the area it serves…"
                className="text-sm"
              />
            </div>

            <fieldset>
              <legend className="text-[13px] font-medium text-foreground">
                Commodities supported by this market
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {COMMODITIES.map((commodity) => {
                  const selected = form.commodities.includes(commodity.id)
                  return (
                    <button
                      key={commodity.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCommodity(commodity.id)}
                      className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:border-ring/50 hover:text-foreground'
                      )}
                    >
                      {selected && <Check className="size-3.5" aria-hidden="true" />}
                      {commodity.name}
                    </button>
                  )
                })}
              </div>
              {errors.commodities && (
                <p role="alert" className="mt-1.5 text-xs text-destructive">{errors.commodities}</p>
              )}
            </fieldset>

            <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="h-9 rounded-xl px-3.5 text-[13px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-9 rounded-xl px-4 text-[13px]">
                {editingMarket ? 'Save changes' : 'Add market'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
